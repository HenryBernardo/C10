// Importa comércios reais do OpenStreetMap (mapa aberto e gratuito) para uma cidade.
// Os dados são © colaboradores do OpenStreetMap (licença ODbL): o site mostra o crédito no rodapé.
//
// Tudo entra OCULTO (active = false) para o admin revisar, completar e publicar no painel.
// Pode rodar de novo: quem já foi importado (mesmo source_ref) é pulado, então só entram os novos.
import { db } from './db';
import { HttpError, normalizePhone, slugify } from './util';
import type { Hours } from '../types';

// Servidores públicos que respondem às consultas do mapa; se um estiver ocupado, tenta o próximo.
const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

async function fetchOverpass(q: string): Promise<Element[]> {
  for (const url of OVERPASS) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'cidade10-importador/1.0' },
        body: new URLSearchParams({ data: q }),
        signal: AbortSignal.timeout(90_000),
      });
      if (res.ok) return ((await res.json()) as { elements: Element[] }).elements;
    } catch { /* fora do ar ou demorou demais: tenta o próximo */ }
  }
  throw new HttpError(502, 'Os servidores do OpenStreetMap estão ocupados agora. Tente de novo em alguns minutos.');
}

type Tags = Record<string, string>;
type Element = { type: 'node' | 'way' | 'relation'; id: number; tags?: Tags };

/** Consulta: tudo com nome que é comércio, comida, saúde, hospedagem ou serviço dentro do município. */
function query(cityName: string) {
  const name = cityName.replace(/["\\]/g, '');
  return `[out:json][timeout:120];
area["name"="${name}"]["boundary"="administrative"]["admin_level"="8"]->.a;
(
  nwr(area.a)["name"]["shop"]["shop"!~"^(vacant|no)$"];
  nwr(area.a)["name"]["amenity"~"^(restaurant|bar|pub|biergarten|nightclub|cafe|fast_food|ice_cream|food_court|pharmacy|dentist|clinic|doctors|veterinary)$"];
  nwr(area.a)["name"]["healthcare"~"^(dentist|clinic|doctor|physiotherapist|laboratory|optometrist|psychotherapist)$"];
  nwr(area.a)["name"]["tourism"~"^(hotel|hostel|guest_house|motel|apartment)$"];
  nwr(area.a)["name"]["office"="travel_agent"];
  nwr(area.a)["name"]["craft"];
);
out tags;`;
}

/** Em qual categoria do Cidade 10 cada tipo do mapa entra (pelo slug da categoria). */
function categoryOf(t: Tags): string | null {
  const { amenity: a, shop: s, tourism: tu, healthcare: h } = t;
  const name = (t.name || '').toLowerCase();
  if (s === 'hairdresser' && (t.hairdresser === 'barber' || /barbe(a)?r/.test(name))) return 'barbearias';
  if (['restaurant', 'fast_food', 'cafe', 'ice_cream', 'food_court'].includes(a!)) return 'restaurantes';
  if (['bar', 'pub', 'biergarten', 'nightclub'].includes(a!)) return 'bares';
  if (a === 'pharmacy' || s === 'chemist') return 'farmacias';
  if (a === 'veterinary' || s === 'pet' || s === 'pet_grooming') return 'pet';
  if (['dentist', 'clinic', 'doctors'].includes(a!) || h) return 'saude';
  if (tu) return 'hospedagem';
  if (t.office === 'travel_agent' || s === 'travel_agency' || s === 'ticket') return 'turismo';
  if (!s && t.craft) return 'servicos';
  if (['bakery', 'pastry', 'confectionery', 'deli', 'chocolate', 'coffee'].includes(s!)) return 'restaurantes';
  if (['supermarket', 'convenience', 'greengrocer', 'butcher', 'beverages', 'alcohol', 'wholesale', 'frozen_food', 'farm', 'seafood', 'dairy', 'health_food'].includes(s!)) return 'mercados';
  if (['hairdresser', 'beauty', 'cosmetics', 'perfumery', 'massage', 'nail', 'tattoo'].includes(s!)) return 'beleza';
  if (['optician', 'medical_supply', 'hearing_aids'].includes(s!)) return 'saude';
  if (['car_repair', 'tyres', 'laundry', 'dry_cleaning', 'copyshop', 'lottery', 'locksmith', 'funeral_directors', 'repair', 'electronics_repair', 'mobile_phone_repair', 'car_wash', 'storage_rental', 'tailor', 'photo'].includes(s!)) return 'servicos';
  if (s) return 'lojas';
  return null;
}

/* ------------------------- Horário (opening_hours) ------------------------- */

const DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function dayList(spec: string): number[] | null {
  const out: number[] = [];
  for (const part of spec.split(',')) {
    const [a, b] = part.split('-').map((d) => DAYS.indexOf(d.trim()));
    if (a < 0 || (b !== undefined && b < 0)) return null;
    if (b === undefined) { out.push(a); continue; }
    for (let d = a; ; d = (d + 1) % 7) { out.push(d); if (d === b) break; } // aceita Sa-Mo (passa pelo domingo)
  }
  return out;
}

/** Converte os formatos mais comuns ("Mo-Fr 08:00-18:00; Sa 08:00-12:00", "24/7"). Se não entender, volta vazio. */
export function parseOpeningHours(raw: string | undefined): Hours {
  if (!raw) return {};
  const all: Hours = {};
  if (raw.trim() === '24/7') { for (let d = 0; d < 7; d++) all[d] = ['00:00', '23:59']; return all; }
  for (let rule of raw.split(';').map((r) => r.trim().replace(/,\s+/g, ',')).filter(Boolean)) {
    if (/^PH\b/.test(rule)) continue; // feriados: o site não usa
    if (/^\d/.test(rule)) rule = `Mo-Su ${rule}`; // só o horário: vale para todos os dias
    const m = rule.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?,?)+)(?:,PH)?\s+(.+)$/);
    const days = m ? dayList(m[1].replace(/,$/, '')) : null;
    const times = m?.[2].trim();
    if (!days || !times) return {}; // formato que não sabemos ler: o admin preenche à mão
    if (/^(off|closed)$/i.test(times)) { days.forEach((d) => delete all[d]); continue; }
    const ranges = times.split(',').map((r) => r.trim().match(/^(\d{1,2}):(\d{2})-(\d{1,2}):(\d{2})\+?$/));
    if (ranges.some((r) => !r)) return {};
    const pad = (h: string, mm: string) => `${h.padStart(2, '0')}:${mm}`;
    let start = '23:59', end = '00:00';
    for (const r of ranges as RegExpMatchArray[]) {
      const s = pad(r[1], r[2]);
      let e = pad(r[3], r[4]);
      if (e === '24:00' || e <= s) e = '23:59'; // fecha à meia-noite ou depois dela
      if (s < start) start = s;
      if (e > end) end = e;
    }
    if (start >= end) return {};
    days.forEach((d) => { all[d] = [start, end]; });
  }
  return all;
}

/* ------------------------------ Outros campos ------------------------------ */

function phoneOf(t: Tags): string | null {
  for (const key of ['contact:whatsapp', 'phone', 'contact:phone', 'contact:mobile', 'mobile']) {
    const first = t[key]?.split(/[;,/]/)[0];
    const p = normalizePhone(first);
    if (p.startsWith('55') && (p.length === 12 || p.length === 13)) return p;
  }
  return null;
}

function instagramOf(t: Tags): string | null {
  const raw = t['contact:instagram'] || t.instagram;
  if (!raw) return null;
  const handle = raw.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//, '').replace(/[/?].*$/, '');
  return /^[\w.]{1,30}$/.test(handle) ? handle : null;
}

const clip = (s: string | undefined, max: number) => (s ? s.trim().slice(0, max) : null) || null;

/* -------------------------------- Importação -------------------------------- */

export type ImportResult = { found: number; created: number; skipped: number; byCategory: Record<string, number> };

/** Busca no OpenStreetMap e cadastra (ocultos) os comércios que ainda não estão no banco. */
export async function importFromOsm(cityId: number): Promise<ImportResult> {
  const city = await db().city.findUnique({ where: { id: cityId } });
  if (!city) throw new HttpError(404, 'Cidade não encontrada.');

  const elements = (await fetchOverpass(query(city.name))).filter((e) => e.tags?.name);

  const [categories, existing] = await Promise.all([
    db().category.findMany({ select: { id: true, slug: true, name: true } }),
    db().business.findMany({ where: { city_id: cityId }, select: { slug: true, source_ref: true, name: true, address: true } }),
  ]);
  const catBySlug = new Map(categories.map((c) => [c.slug, c]));
  const refs = new Set(existing.map((b) => b.source_ref).filter(Boolean));
  const slugs = new Set(existing.map((b) => b.slug));
  const seen = new Set(existing.map((b) => `${slugify(b.name)}|${slugify(b.address ?? '')}`));

  const rows = [];
  const byCategory: Record<string, number> = {};
  let skipped = 0;
  for (const e of elements) {
    const t = e.tags!;
    const ref = `osm:${e.type}/${e.id}`;
    const cat = catBySlug.get(categoryOf(t) ?? '');
    const name = clip(t.name, 100)!;
    const address = t['addr:street'] ? clip([t['addr:street'], t['addr:housenumber']].filter(Boolean).join(', '), 150) : null;
    const key = `${slugify(name)}|${slugify(address ?? '')}`;
    // Pula: já importado, sem categoria que sirva, ou o mesmo nome no mesmo endereço (ponto e prédio repetidos no mapa).
    if (refs.has(ref) || !cat || seen.has(key)) { skipped++; continue; }
    seen.add(key);

    const base = slugify(name) || 'negocio';
    let slug = base;
    for (let i = 2; slugs.has(slug); i++) slug = `${base}-${i}`;
    slugs.add(slug);

    rows.push({
      city_id: cityId, category_id: cat.id, slug, name, address, source_ref: ref,
      neighborhood: clip(t['addr:suburb'] || t['addr:neighbourhood'] || t['addr:district'], 80),
      description: clip(t.description, 500),
      phone: phoneOf(t),
      instagram: instagramOf(t),
      hours: parseOpeningHours(t.opening_hours),
      active: false,
    });
    byCategory[cat.name] = (byCategory[cat.name] ?? 0) + 1;
  }

  for (let i = 0; i < rows.length; i += 200) {
    await db().business.createMany({ data: rows.slice(i, i + 200), skipDuplicates: true });
  }
  return { found: elements.length, created: rows.length, skipped, byCategory };
}
