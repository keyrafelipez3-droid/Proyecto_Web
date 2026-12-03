import { build } from 'esbuild';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const aqui = (r) => fileURLToPath(new URL(r, import.meta.url));

const resultado = await build({
  entryPoints: [aqui('../viaje-web/entrada.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  write: false,
  legalComments: 'none',
});

const codigo = resultado.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');

const html = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><style>html,body{margin:0;height:100%;overflow:hidden;background:#fbf3e4;touch-action:none}#lienzo{display:block;width:100%;height:100%}</style></head><body><canvas id="lienzo"></canvas><script>${codigo}</script></body></html>`;

writeFileSync(aqui('../src/viaje/escenaHtml.ts'), `export const ESCENA_HTML = ${JSON.stringify(html)};\n`);
console.log(`escenaHtml.ts: ${(html.length / 1024).toFixed(0)} KB`);
