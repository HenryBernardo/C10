import Link from 'next/link';
import type { CSSProperties } from 'react';
import { Icon, CategoryIcon } from '@/components/Icon';
import type { Business, City } from '@/lib/types';

export type OpenStatus = { open: boolean; label: string };

/** Cartão do comércio: capa arredondada com a cor e o ícone da categoria, e as informações embaixo. */
export function BizCard({ b, city, status }: { b: Business; city: City; status: OpenStatus | null }) {
  const badge = b.featured ? 'Destaque' : b.booking_enabled ? 'Agenda online' : null;
  return (
    <Link className="biz-card" href={`/${city.slug}/${b.slug}`} style={{ '--c': b.category_color } as CSSProperties}>
      <div className="cover">
        <span className="cover-ic"><CategoryIcon slug={b.category_slug} size={64} /></span>
        {badge && <span className="badge">{badge}</span>}
      </div>
      <div className="biz-info">
        <div className="biz-line">
          <h3>{b.name}</h3>
          {b.booking_enabled && <span className="biz-cal" title="Agenda online"><Icon name="calendar" size={14} /></span>}
        </div>
        <p className="muted">{b.category_name}{b.neighborhood ? ` · ${b.neighborhood}` : ''}</p>
        {b.description && <p className="muted clamp">{b.description}</p>}
        {status && <p className={`biz-status ${status.open ? 'open' : ''}`}>{status.label}</p>}
      </div>
    </Link>
  );
}

export function Cta({ city }: { city?: City | null }) {
  return (
    <section className="container">
      <div className="cta">
        <div>
          <h2>{city ? `Tem um negócio em ${city.name}?` : 'Tem um negócio?'}</h2>
          <p>Página própria, botão de WhatsApp e agenda online. Comece grátis.</p>
        </div>
        <Link className="btn btn-brand btn-lg" href={`/cadastre-seu-negocio${city ? `?cidade=${city.slug}` : ''}`}>
          Anuncie seu negócio
        </Link>
      </div>
    </section>
  );
}
