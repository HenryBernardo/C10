// 404 para endereços que não batem com nenhuma rota (o app tem dois layouts raiz: guia e painéis).
import type { Metadata } from 'next';
import { fontClass } from '@/lib/fonts';
import Link from 'next/link';
import '@/styles/c10.css';

export const metadata: Metadata = { title: 'Página não encontrada · Cidade 10' };

export default function GlobalNotFound() {
  return (
    <html lang="pt-BR" className={fontClass}>
      <body>
        <main className="container page">
          <div className="empty">
            <h1>Ops, não achamos essa página.</h1>
            <Link className="btn btn-dark" href="/">Voltar ao início</Link>
          </div>
        </main>
      </body>
    </html>
  );
}
