import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Envío de correos por la API HTTP de Resend (https://resend.com, plan gratis de 3000 correos al mes).
 * Se usa HTTP y no SMTP porque Render bloquea los puertos SMTP en el plan gratis.
 * Variables: RESEND_API_KEY y CORREO_REMITENTE (por ejemplo "Banco de Alimentos <avisos@tu-dominio.bo>").
 * Sin RESEND_API_KEY no se envía nada: los avisos quedan solo dentro del sistema.
 */
@Injectable()
export class CorreoService {
  private readonly logger = new Logger(CorreoService.name);

  constructor(private readonly config: ConfigService) {}

  get configurado() {
    return Boolean(this.config.get<string>('RESEND_API_KEY'));
  }

  async enviar(para: string, asunto: string, texto: string, enlace?: string): Promise<string> {
    const clave = this.config.get<string>('RESEND_API_KEY');
    if (!clave) return 'sin-correo';
    const web = (this.config.get<string>('WEB_URL') || 'https://bab-web-five.vercel.app').replace(/\/$/, '');
    const url = enlace ? (enlace.startsWith('http') ? enlace : `${web}${enlace}`) : undefined;
    const escapar = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
    const html = `<div style="font-family:Arial,sans-serif;font-size:16px;color:#2b2118;max-width:560px">
<h2 style="color:#C02126;margin:0 0 12px">${escapar(asunto)}</h2>
<p style="white-space:pre-line">${escapar(texto)}</p>
${url ? `<p><a href="${escapar(url)}" style="background:#C02126;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Abrir en el sistema</a></p>` : ''}
<p style="color:#7a6a5a;font-size:13px">Banco de Alimentos de Bolivia · Este es un aviso automático.</p></div>`;
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${clave}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: this.config.get<string>('CORREO_REMITENTE') || 'Banco de Alimentos de Bolivia <onboarding@resend.dev>',
          to: [para],
          subject: asunto,
          html,
          text: `${texto}${url ? `\n\n${url}` : ''}`,
        }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) {
        const detalle = await res.text().catch(() => '');
        this.logger.warn(`Correo a ${para} no enviado (${res.status}): ${detalle.slice(0, 200)}`);
        return `error ${res.status}`;
      }
      return 'enviado';
    } catch (e) {
      this.logger.warn(`Correo a ${para} no enviado: ${(e as Error).message}`);
      return 'error de red';
    }
  }
}
