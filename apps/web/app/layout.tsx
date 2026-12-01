import type { Metadata, Viewport } from 'next';
import { Onest, Space_Grotesk } from 'next/font/google';
import './globals.css';
import './tema-futurista.css';
import { SesionProvider } from '@/lib/sesion';
import { Shell } from '@/components/Shell';

const texto = Onest({ subsets: ['latin'], variable: '--fuente-texto', display: 'swap' });
const titulos = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--fuente-titulos', display: 'swap' });

export const metadata: Metadata = {
  title: 'Banco de Alimentos de Bolivia',
  description: 'Trazabilidad de donaciones del Banco de Alimentos de Bolivia',
};

export const viewport: Viewport = { themeColor: '#07080d' };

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
