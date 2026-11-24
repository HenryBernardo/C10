import { Plus_Jakarta_Sans } from 'next/font/google';

// Uma fonte só para títulos e textos, em todo o site (guia, agendamento e painéis).
const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-body', weight: ['400', '500', '600', '700', '800'], display: 'swap' });

/** Classe para pôr no <html>: define a variável CSS --font-body. */
export const fontClass = jakarta.variable;
