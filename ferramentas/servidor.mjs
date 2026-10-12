import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ehPrincipal } from './lib/cli.mjs';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.txt': 'text/plain; charset=utf-8',
};

export function criarServidor(raiz) {
  const base = resolve(raiz);
  return createServer(async (requisicao, resposta) => {
    try {
      const url = new URL(requisicao.url, 'http://localhost');
      let caminho = decodeURIComponent(url.pathname);
      if (caminho.endsWith('/')) caminho += 'index.html';
      const alvo = resolve(base, `.${caminho}`);
      if (alvo !== base && !alvo.startsWith(base + sep)) {
        resposta.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
        resposta.end('proibido');
        return;
      }
      const info = await stat(alvo);
      if (!info.isFile()) throw new Error('não é arquivo');
      const corpo = await readFile(alvo);
      resposta.writeHead(200, { 'Content-Type': TIPOS[extname(alvo).toLowerCase()] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
      resposta.end(corpo);
    } catch {
      resposta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      resposta.end('não encontrado');
    }
  });
}

if (ehPrincipal(import.meta.url)) {
  const porta = Number(process.env.PORTA ?? 8080);
  const raiz = fileURLToPath(new URL('../jogo/', import.meta.url));
  criarServidor(raiz).listen(porta, () => console.log(`Jogo em http://localhost:${porta}/  (Ctrl+C para parar)`));
}
