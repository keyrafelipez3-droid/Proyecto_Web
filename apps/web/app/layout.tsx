import type { Metadata } from 'next';
import './globals.css';
import { SesionProvider } from '@/lib/sesion';
import { Shell } from '@/components/Shell';

export const metadata: Metadata = {
  title: 'Banco de Alimentos de Bolivia',
  description: 'Trazabilidad de donaciones del Banco de Alimentos de Bolivia',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        <SesionProvider>
          <Shell>{children}</Shell>
        </SesionProvider>
      </body>
    </html>
  );
}
