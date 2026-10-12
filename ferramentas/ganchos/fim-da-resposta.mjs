import { caminhos } from '../lib/caminhos.mjs';
import { ehPrincipal } from '../lib/cli.mjs';
import { alvoDaTarefa, eventosIaDaTarefa, registrarEventoIa } from '../lib/commits.mjs';
import { lerEstado } from '../lib/estado.mjs';
import { AUTOR_IA, commitarCaminho } from '../lib/git.mjs';
import { executarGancho } from './comum.mjs';

export function aoTerminarResposta({ c = caminhos(), entrada = {}, ts = new Date().toISOString() } = {}) {
  const estado = lerEstado(c.estado);
  if (!estado || estado.condicao !== 'ia') return null;
  const n = eventosIaDaTarefa(c, estado).filter((e) => e.evento === 'prompt').length;
  const commit = commitarCaminho(c.raiz, 'jogo', `ia: resposta ${n} ${alvoDaTarefa(estado)}`, { autor: AUTOR_IA });
  registrarEventoIa(c, estado, { ts, evento: 'resposta', n, commit: commit ?? '', sessao: entrada.session_id ?? '', transcricao: entrada.transcript_path ?? '' });
  return { n, commit };
}

if (ehPrincipal(import.meta.url)) executarGancho((entrada) => aoTerminarResposta({ entrada }));
