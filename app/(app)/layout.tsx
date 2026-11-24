import type { Metadata, Viewport } from 'next';
import { fontClass } from '@/lib/fonts';
import { Toaster } from '@/components/ui';
import '@/styles/base.css';

export const metadata: Metadata = {
  title: 'Cidade 10',
  icons: { icon: '/img/icon.svg' },
  robots: { index: false },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#ffffff' };

/** Layout do agendamento do cliente e dos painéis (cidade e barbearia). */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={fontClass}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
