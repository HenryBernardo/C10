import 'server-only';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { getCities, getCity, getCityCategories } from '@/lib/server/c10';
import { Icon } from '@/components/Icon';
import { ONLY_CITY } from '@/lib/cities';
import type { City } from '@/lib/types';

export function Logo() {
  return <><img src="/img/c10.svg" alt="" width={32} height={32} /><span>Cidade<b>10</b></span></>;
}

type Search = { q?: string; category?: string };

/**
 * Topo, rodapé e barra de abas do celular em volta de cada página do guia.
 * - `search`: valores atuais da busca (mostra a busca grande no topo).
 * - `subnav`: faixa que fica presa logo abaixo do topo (ex.: categorias).
 * - `mobileBar`: barra fixa no rodapé do celular (troca a barra de abas).
 */
export async function Shell({ city, children, mobileBar, search, subnav }: {
  city?: City | null; children: ReactNode; mobileBar?: ReactNode; search?: Search; subnav?: ReactNode;
}) {
  const [cities, searchCity] = await Promise.all([getCities(), city ? city : ONLY_CITY ? getCity(ONLY_CITY) : null]);
  const cats = searchCity ? await getCityCategories(searchCity.id) : [];
  const home = searchCity ? `/${searchCity.slug}` : '/';
  const signup = `/cadastre-seu-negocio${searchCity && !ONLY_CITY ? `?cidade=${searchCity.slug}` : ''}`;

  return (
    <div className="site">
      <header className={`topbar ${search ? 'topbar-big' : ''}`}>
        <div className="topbar-inner">
          <Link href={home} className="logo" aria-label="Cidade 10 — início"><Logo /></Link>

          {searchCity && (
            // A busca sempre vai para a página da cidade; se escolher uma categoria, ela redireciona.
            <form className="search-pill" action={`/${searchCity.slug}`} method="get" role="search">
              <label className="sp-seg sp-what">
                <span className="sp-label">O que você procura?</span>
                <input name="q" defaultValue={search?.q ?? ''} placeholder={`Buscar em ${searchCity.name}`} aria-label="Buscar" />
              </label>
              <span className="sp-div" />
              <label className="sp-seg sp-cat">
                <span className="sp-label">Categoria</span>
                <select name="categoria" defaultValue={search?.category ?? ''} aria-label="Categoria">
                  <option value="">Todas</option>
                  {cats.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
                </select>
              </label>
              <button className="sp-go" aria-label="Buscar"><Icon name="search" size={16} /><span>Buscar</span></button>
            </form>
          )}

          <div className="top-right">
            <Link href={signup} className="top-link hide-sm">Anuncie seu negócio</Link>
            {!ONLY_CITY && (
              <details className="menu-wrap">
                <summary className="top-icon" aria-label="Trocar de cidade"><Icon name="globe" size={17} /></summary>
                <div className="menu">
                  {cities.map((c) => <Link key={c.id} href={`/${c.slug}`}>{c.name}<span className="uf">{c.state}</span></Link>)}
                </div>
              </details>
            )}
            <details className="menu-wrap">
              <summary className="user-pill" aria-label="Menu"><Icon name="menu" size={16} /><span className="user-ava"><Icon name="user" size={16} /></span></summary>
              <div className="menu">
                <Link href="/entrar"><b>Entrar</b></Link>
                <Link href="/meu-horario">Meu horário</Link>
                <hr />
                <Link href={signup}>Anuncie seu negócio</Link>
                <Link href={`${home}#lista`}>Todos os comércios</Link>
              </div>
            </details>
          </div>
        </div>
        {subnav}
      </header>

      {children}

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <h4>Para você</h4>
            <Link href={`${home}#lista`}>Todos os comércios</Link>
            <Link href="/meu-horario">Meu horário</Link>
            {!ONLY_CITY && cities.map((c) => <Link key={c.id} href={`/${c.slug}`}>{c.name}</Link>)}
          </div>
          <div>
            <h4>Para negócios</h4>
            <Link href={signup}>Anuncie seu negócio</Link>
            <Link href="/entrar">Entrar no painel</Link>
          </div>
          <div>
            <h4>Cidade 10</h4>
            <p>O guia do comércio local. Encontre, chame no WhatsApp e agende sem sair de casa.</p>
          </div>
        </div>
        <div className="container subfooter">
          <span>© {new Date().getFullYear()} Cidade 10 · Parte dos dados de comércios: <a className="osm-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© colaboradores do OpenStreetMap</a></span>
          {searchCity && <span><Icon name="pin" size={14} /> {searchCity.name} - {searchCity.state}</span>}
        </div>
      </footer>

      {mobileBar ?? (
        <nav className="tabbar" aria-label="Navegação">
          <Link href={home}><Icon name="search" size={22} /><span>Explorar</span></Link>
          <Link href="/meu-horario"><Icon name="calendar" size={22} /><span>Meu horário</span></Link>
          <Link href="/entrar"><Icon name="user" size={22} /><span>Entrar</span></Link>
        </nav>
      )}
    </div>
  );
}

/** Esqueleto mostrado enquanto os dados da página carregam. */
export function ShellSkeleton() {
  return (
    <div className="site">
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="logo"><Logo /></Link>
        </div>
      </header>
      <div className="container sk-grid">
        {Array.from({ length: 8 }, (_, i) => <div key={i}><div className="skeleton" /><div className="skeleton line" /><div className="skeleton line short" /></div>)}
      </div>
    </div>
  );
}
