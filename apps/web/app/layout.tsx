import type { Metadata, Viewport } from 'next';
import { Archivo, Atkinson_Hyperlegible_Next } from 'next/font/google';
import './globals.css';
import './tema-jucumari.css';
import './brechas.css';
import { SesionProvider } from '@/lib/sesion';
import { Shell } from '@/components/Shell';
import { SCRIPT_TEMA } from '@/lib/tema-script';
import './extras.css';

const texto = Atkinson_Hyperlegible_Next({ subsets: ['latin', 'latin-ext'], variable: '--fuente-texto', display: 'swap' });
const titulos = Archivo({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--fuente-titulos', display: 'swap' });

export const metadata: Metadata = {
  title: 'Banco de Alimentos de Bolivia',
  description: 'Trazabilidad de donaciones del Banco de Alimentos de Bolivia',
};

export const viewport: Viewport = { themeColor: '#2e1f16' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${texto.variable} ${titulos.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body>
        <SesionProvider>
          <Shell>{children}</Shell>
        </SesionProvider>
      </body>
    </html>
  );
}
