import 'server-only';
import Link from 'next/link';
import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { getCity, getCategory, getCityCategories, searchBusinesses, openStatus } from '@/lib/server/c10';
import { nowMin, todayWeekday } from '@/lib/server/time';
import { Shell } from './Shell';
import { BizCard, Cta } from './BizCard';
import { Icon, CategoryIcon } from '@/components/Icon';

/** Página da cidade (e da categoria dentro da cidade): faixa de categorias, destaques e a lista de comércios. */
export async function CityView({ citySlug, categorySlug, q: rawQ }: { citySlug: string; categorySlug?: string; q?: string }) {
  await connection();
  const city = await getCity(citySlug);
  if (!city) notFound();
  const category = categorySlug ? await getCategory(categorySlug) : undefined;
  if (categorySlug && !category) notFound();
  const q = (rawQ ?? '').trim().slice(0, 80);
  const filtered = Boolean(category || q);

  const [cats, list, featured] = await Promise.all([
    getCityCategories(city.id),
    searchBusinesses(city.id, { categoryId: category?.id, q }),
    filtered ? Promise.resolve([]) : searchBusinesses(city.id, { featured: true }),
  ]);
  const wd = todayWeekday();
  const now = nowMin();
  const status = (b: (typeof list)[number]) => openStatus(b.hours, wd, now);
  const openNow = list.filter((b) => status(b).open).length;
  const title = category
    ? `${category.name} em ${city.name}`
    : q ? `Resultados para “${q}”` : `Todos os comércios de ${city.name}`;

  const subnav = (
    <nav className="catbar" aria-label="Categorias">
      <div className="catbar-inner">
        <Link href={`/${city.slug}`} className={`cb ${!category ? 'active' : ''}`}>
          <Icon name="grid" size={24} /><span>Todos</span>
        </Link>
        {cats.map((c) => (
          <Link key={c.id} href={`/${city.slug}/categoria/${c.slug}`} className={`cb ${category?.id === c.id ? 'active' : ''}`}>
            <CategoryIcon slug={c.slug} size={24} /><span>{c.name}</span>
          </Link>
        ))}
      </div>
    </nav>
  );

  return (
    <Shell city={city} search={{ q, category: category?.slug }} subnav={subnav}>
      <main className="container page">
        {featured.length > 0 && (
          <section className="row-sec">
            <div className="row-head">
              <h2>Destaques em {city.name} <Icon name="chevron" size={18} /></h2>
              <p>Escolhidos pela equipe do Cidade 10</p>
            </div>
            <div className="scroller">
              {featured.map((b) => <BizCard key={b.id} b={b} city={city} status={status(b)} />)}
            </div>
          </section>
        )}

        <section className="row-sec" id="lista">
          <div className="row-head">
            <h2>{title}</h2>
            <p>
              {list.length} {list.length === 1 ? 'comércio' : 'comércios'}
              {openNow > 0 && <> · <span className="open-dot">{openNow} {openNow === 1 ? 'aberto' : 'abertos'} agora</span></>}
            </p>
          </div>
          {list.length ? (
            <div className="biz-grid">{list.map((b) => <BizCard key={b.id} b={b} city={city} status={status(b)} />)}</div>
          ) : (
            <div className="empty">
              <Icon name="search" size={28} />
              <h3>Nada encontrado por aqui</h3>
              <p>Tente outra palavra ou veja todas as categorias.</p>
              <Link className="btn btn-dark" href={`/${city.slug}`}>Ver todos os comércios</Link>
            </div>
          )}
        </section>

        {!filtered && cats.length > 0 && (
          <section className="row-sec">
            <div className="row-head"><h2>Explore por categoria</h2></div>
            <div className="cat-tiles">
              {cats.map((c) => (
                <Link key={c.id} href={`/${city.slug}/categoria/${c.slug}`} className="cat-tile" style={{ '--c': c.color } as CSSProperties}>
                  <span className="ct-ic"><CategoryIcon slug={c.slug} size={22} /></span>
                  <span><b>{c.name}</b><small>{c.total} {c.total === 1 ? 'lugar' : 'lugares'}</small></span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>
      <Cta city={city} />
    </Shell>
  );
}
