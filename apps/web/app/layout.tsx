import type { Metadata, Viewport } from 'next';
import { DM_Serif_Display, Onest } from 'next/font/google';
import './globals.css';
import { SesionProvider } from '@/lib/sesion';
import { Shell } from '@/components/Shell';

// Tipografías del sitio oficial del BAB: Onest para el texto y DM Serif Display para los títulos.
const texto = Onest({ subsets: ['latin'], variable: '--fuente-texto', display: 'swap' });
const titulos = DM_Serif_Display({ subsets: ['latin'], weight: '400', variable: '--fuente-titulos', display: 'swap' });

export const metadata: Metadata = {
  title: 'Banco de Alimentos de Bolivia',
  description: 'Trazabilidad de donaciones del Banco de Alimentos de Bolivia',
};

export const viewport: Viewport = { themeColor: '#c02126' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${texto.variable} ${titulos.variable}`}>
      <body>
        <SesionProvider>
          <Shell>{children}</Shell>
        </SesionProvider>
      </body>
    </html>
  );
}
