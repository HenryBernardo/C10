import type { Metadata, Viewport } from 'next';
import { fontClass } from '@/lib/fonts';
import '@/styles/c10.css';

export const metadata: Metadata = {
  title: 'Cidade 10 · O guia do comércio da sua cidade',
  description: 'Encontre restaurantes, barbearias, mercados e serviços perto de você. Escolha sua cidade.',
  icons: { icon: '/img/c10.svg' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

/** Layout do guia público (páginas das cidades e dos comércios) e das telas de login. */
export default function GuideLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className={fontClass}>
      <body>{children}</body>
    </html>
  );
}
