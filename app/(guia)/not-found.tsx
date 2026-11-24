import Link from 'next/link';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/guide/Shell';

export default function NotFound() {
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="logo"><Logo /></Link>
        </div>
      </header>
      <main className="container page">
        <div className="empty">
          <Icon name="search" size={32} />
          <h3>Ops, não achamos essa página.</h3>
          <Link className="btn btn-dark" href="/">Voltar ao início</Link>
        </div>
      </main>
    </>
  );
}
