import { appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { caminhos } from '../lib/caminhos.mjs';
import { ehPrincipal } from '../lib/cli.mjs';
import { alvoDaTarefa, eventosIaDaTarefa, registrarEventoIa } from '../lib/commits.mjs';
import { lerEstado } from '../lib/estado.mjs';
import { AUTOR_IA, commitarCaminho } from '../lib/git.mjs';
import { executarGancho } from './comum.mjs';

export function aoEnviarPrompt({ c = caminhos(), entrada = {}, ts = new Date().toISOString() } = {}) {
  const estado = lerEstado(c.estado);
  if (!estado || estado.condicao !== 'ia') return null;
  const texto = String(entrada.prompt ?? '').trim();
  if (texto.startsWith('/')) {
    registrarEventoIa(c, estado, { ts, evento: 'comando', sessao: entrada.session_id ?? '', transcricao: entrada.transcript_path ?? '', detalhe: texto.split(/\s+/)[0] });
    return null;
  }
  const anteriores = eventosIaDaTarefa(c, estado);
  const n = anteriores.filter((e) => e.evento === 'prompt').length + 1;
  const ultimo = [...anteriores].reverse().find((e) => ['prompt', 'resposta', 'interrompida'].includes(e.evento));
  const alvo = alvoDaTarefa(estado);
  const sessao = entrada.session_id ?? '';
  const transcricao = entrada.transcript_path ?? '';
  let commitManual = '';
  if (ultimo?.evento === 'prompt') {
    const commit = commitarCaminho(c.raiz, 'jogo', `ia-interrompida: resposta ${n - 1} ${alvo}`, { autor: AUTOR_IA });
    registrarEventoIa(c, estado, { ts, evento: 'interrompida', n: n - 1, commit: commit ?? '', sessao, transcricao });
  } else {
    commitManual = commitarCaminho(c.raiz, 'jogo', `manual: antes do prompt ${n} ${alvo}`) ?? '';
  }
  registrarEventoIa(c, estado, { ts, evento: 'prompt', n, commit: commitManual, sessao, transcricao, detalhe: entrada.permission_mode ?? '' });
  mkdirSync(c.prompts, { recursive: true });
  appendFileSync(join(c.prompts, `${alvo}.md`), `\n## Prompt ${n} — ${ts}\n\n${entrada.prompt ?? ''}\n`, 'utf8');
  return { n };
}

if (ehPrincipal(import.meta.url)) executarGancho((entrada) => aoEnviarPrompt({ entrada }));
