import { Suspense, type CSSProperties } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getBusiness, getCity, searchBusinesses, openStatus } from '@/lib/server/c10';
import { nowMin, todayWeekday } from '@/lib/server/time';
import { Shell, ShellSkeleton } from '@/components/guide/Shell';
import { BizCard } from '@/components/guide/BizCard';
import { Icon, CategoryIcon } from '@/components/Icon';
import { WEEKDAYS, fmtPhone, initials, whatsLink } from '@/lib/format';
import type { Business, City } from '@/lib/types';

type Props = PageProps<'/[city]/[biz]'>;

const fullAddress = (b: Business, city: City) => [b.address, b.neighborhood, `${city.name} - ${city.state}`].filter(Boolean).join(', ');
const mapsLink = (b: Business, city: City) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress(b, city))}`;

async function load(params: Props['params']) {
  const p = await params;
  const city = await getCity(p.city);
  const biz = city ? await getBusiness(city.id, p.biz) : undefined;
  return { city, biz };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection(); // lê o banco a cada visita
  const { city, biz } = await load(params);
  if (!city || !biz) return { title: 'Página não encontrada · Cidade 10' };
  return {
    title: `${biz.name} · ${biz.category_name} em ${city.name} · Cidade 10`,
    description: `${biz.description ?? ''} ${biz.address ?? ''}, ${biz.neighborhood ?? ''} - ${city.name}.`.trim(),
  };
}

export default function BusinessPage({ params }: Props) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <Content params={params} />
    </Suspense>
  );
}

async function Content({ params }: Pick<Props, 'params'>) {
  await connection();
  const { city, biz: b } = await load(params);
  if (!city || !b) notFound();

  const wd = todayWeekday();
  const now = nowMin();
  const st = openStatus(b.hours, wd, now);
  const related = (await searchBusinesses(city.id, { categoryId: b.category_id })).filter((x) => x.id !== b.id).slice(0, 3);
  const bookingHref = `/${city.slug}/${b.slug}/agendar`;
  const whatsHref = b.phone ? whatsLink(b.phone, `Olá! Vi o ${b.name} no Cidade 10 e gostaria de mais informações.`) : null;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: b.name,
    description: b.description,
    address: { '@type': 'PostalAddress', streetAddress: b.address, addressLocality: city.name, addressRegion: city.state, addressCountry: 'BR' },
    ...(b.phone && { telephone: `+${b.phone}` }),
  };

  const firstOpen = (() => {
    const h = b.hours?.[wd];
    return h && h[0] === '00:00' && h[1] === '23:59' ? 'Aberto 24 horas' : h ? `Hoje: ${h[0]} – ${h[1]}` : 'Fechado hoje';
  })();

  const mobileBar = (
    <div className="mobile-bar">
      <div className="mb-info">
        <b>{b.name}</b>
        <span className={`biz-status ${st.open ? 'open' : ''}`}>{st.label}</span>
      </div>
      {b.booking_enabled ? <a className="btn btn-brand" href={bookingHref}>Agendar</a>
        : whatsHref ? <a className="btn btn-whats" target="_blank" rel="noopener" href={whatsHref}>WhatsApp</a>
        : <a className="btn btn-dark" target="_blank" rel="noopener" href={mapsLink(b, city)}>Como chegar</a>}
    </div>
  );

  return (
    <Shell city={city} mobileBar={mobileBar}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\u003c') }} />
      <main className="container listing">
        <div className="crumbs">
          <Link href={`/${city.slug}`}>{city.name}</Link> <Icon name="chevron" size={12} />
          <Link href={`/${city.slug}/categoria/${b.category_slug}`}>{b.category_name}</Link>
        </div>
        <h1 className="listing-title">{b.name}</h1>
        <div className="listing-sub">
          {b.featured && <span><Icon name="star" size={14} /> <b>Destaque</b></span>}
          <span className={`biz-status ${st.open ? 'open' : ''}`}>{st.label}</span>
          {b.neighborhood && <a href="#local">{b.neighborhood}, {city.name}</a>}
        </div>

        <div className="hero-cover" style={{ '--c': b.category_color } as CSSProperties}>
          <span className="hc-ic" aria-hidden="true"><CategoryIcon slug={b.category_slug} size={150} /></span>
          <span className="hc-ava">{initials(b.name)}</span>
        </div>

        <div className="listing-grid">
          <div className="listing-main">
            <section className="ls">
              <h2>{b.category_name} em {b.neighborhood ? `${b.neighborhood}, ` : ''}{city.name}</h2>
              <p className="muted">{firstOpen}{b.booking_enabled ? ' · Agenda online' : ''}{b.phone ? ' · Atende no WhatsApp' : ''}</p>
            </section>

            <section className="ls host">
              <span className="host-ava" style={{ '--c': b.category_color } as CSSProperties}><CategoryIcon slug={b.category_slug} size={22} /></span>
              <div>
                <b>{b.name}</b>
                <p className="muted">{[b.phone && fmtPhone(b.phone), b.instagram && `@${b.instagram}`].filter(Boolean).join(' · ') || b.category_name}</p>
              </div>
            </section>

            <section className="ls perks-list">
              {b.booking_enabled && <div><Icon name="calendar" size={24} /><span><b>Agende online, 24 horas</b><small>Escolha o serviço, o profissional e o horário em menos de um minuto.</small></span></div>}
              {whatsHref && <div><Icon name="chat" size={24} /><span><b>Fale direto no WhatsApp</b><small>Tire dúvidas, faça pedidos ou peça orçamento.</small></span></div>}
              {b.address && <div><Icon name="pin" size={24} /><span><b>{b.address}</b><small>{b.neighborhood ? `${b.neighborhood} · ` : ''}{city.name} - {city.state}</small></span></div>}
            </section>

            {b.description && (
              <section className="ls" id="sobre">
                <h2>Sobre</h2>
                <p className="about">{b.description}</p>
              </section>
            )}

            <section className="ls" id="horarios">
              <h2>Horário de funcionamento</h2>
              <table className="hours"><tbody>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                  const h = b.hours?.[d];
                  return (
                    <tr key={d} className={d === wd ? 'today' : undefined}>
                      <td>{WEEKDAYS[d]}{d === wd && <span className="today-tag">hoje</span>}</td>
                      <td>{h ? (h[0] === '00:00' && h[1] === '23:59' ? '24 horas' : `${h[0]} – ${h[1]}`) : <span className="muted">Fechado</span>}</td>
                    </tr>
                  );
                })}
              </tbody></table>
            </section>
          </div>

          <aside>
            <div className="book-card">
              <div className="bc-head">
                <b>{b.booking_enabled ? 'Agende seu horário' : 'Fale com o comércio'}</b>
                <span className={`biz-status ${st.open ? 'open' : ''}`}>{st.label}</span>
              </div>
              <div className="bc-box">
                <div><small>Categoria</small><span>{b.category_name}</span></div>
                <div><small>Hoje</small><span>{firstOpen.replace('Hoje: ', '')}</span></div>
              </div>
              {b.booking_enabled && <a className="btn btn-brand btn-block btn-lg" href={bookingHref}>Agendar horário</a>}
              {whatsHref && <a className={`btn btn-block ${b.booking_enabled ? '' : 'btn-whats btn-lg'}`} target="_blank" rel="noopener" href={whatsHref}><Icon name="chat" size={17} /> Chamar no WhatsApp</a>}
              <a className="btn btn-block" target="_blank" rel="noopener" href={mapsLink(b, city)}><Icon name="route" size={17} /> Como chegar</a>
              {b.instagram && <a className="btn btn-block" target="_blank" rel="noopener" href={`https://instagram.com/${b.instagram}`}><Icon name="instagram" size={17} /> @{b.instagram}</a>}
              <p className="bc-note">{b.booking_enabled ? 'Você recebe a confirmação na hora, sem pagar nada pelo site.' : 'Contato direto com o comércio, sem intermediários.'}</p>
            </div>
          </aside>
        </div>

        {b.address && (
          <section className="ls wide" id="local">
            <h2>Onde fica</h2>
            <p className="muted">{fullAddress(b, city)}</p>
            <div className="map">
              <iframe title="Mapa" loading="lazy" referrerPolicy="no-referrer-when-downgrade"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(fullAddress(b, city))}&z=15&output=embed`} />
            </div>
          </section>
        )}

        {related.length > 0 && (
          <section className="ls wide">
            <h2>Outros em {b.category_name.toLowerCase()}</h2>
            <div className="biz-grid">{related.map((r) => <BizCard key={r.id} b={r} city={city} status={openStatus(r.hours, wd, now)} />)}</div>
          </section>
        )}
      </main>
    </Shell>
  );
}
