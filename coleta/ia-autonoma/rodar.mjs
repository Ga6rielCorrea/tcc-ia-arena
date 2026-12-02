import { execFileSync, spawn } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ARENA = 'C:\\Users\\gabri\\Documents\\arena';
const BASE = '6d7e13c61cb7a660b329e7c1c9b9ba7fc025ed45';
const LIMITE_MIN = 120;
const ALVOS = [
  'p0-moeda', 'p0-coracao',
  'p1-patrulheiro', 'p1-perseguidor',
  'p2-escudo', 'p2-turbo',
  'p3-menu-principal', 'p3-menu-pausa',
  'p4-recordes', 'p4-configuracoes',
  'p5-painel-vida', 'p5-painel-tempo',
  'p6-chaves-portas', 'p6-alavancas-grades',
];
const PERMITIDOS = [
  'Bash(npm run test:jogo)', 'Bash(npm run test:jogo *)',
  'Bash(npm test)', 'Bash(npm test *)',
  'Bash(node --test *)', 'Bash(node --check *)',
];
const AVISO = 'Trabalhe sozinho até terminar: ninguém vai responder perguntas durante a tarefa.';

const importar = (relativo) => import(pathToFileURL(join(ARENA, ...relativo.split('/'))).href);
const { argumentosDoClaude, ambienteDoClaude } = await importar('ferramentas/ia.mjs');
const { rodarTestes, lerItens } = await importar('ferramentas/avaliar.mjs');
const { caminhos, pastaDeProjetoClaude } = await importar('ferramentas/lib/caminhos.mjs');
const { AUTOR_IA, commitarCaminho, existeRef, git, ramoAtual, temMudancas } = await importar('ferramentas/lib/git.mjs');
const { anexarCsv, lerCsv } = await importar('ferramentas/lib/csv.mjs');

const c = caminhos(ARENA);
const SAIDA = join(AQUI, 'resultados');
const ARQ = {
  resultados: join(SAIDA, 'resultados.csv'),
  rodadas: join(SAIDA, 'rodadas.csv'),
  chamadas: join(SAIDA, 'chamadas.csv'),
  respostas: join(SAIDA, 'respostas'),
  transcricoes: join(SAIDA, 'transcricoes'),
};
const COLUNAS_RESULTADOS = ['alvo', 'situacao', 'inicio', 'entrega', 'fim', 'te_min', 'tc_min', 't_min', 'rodadas', 'acerto_entrega', 'total_auto', 'chamadas', 'turnos', 'api_min', 'custo_usd', 'tokens_entrada', 'tokens_saida', 'tokens_cache_leitura', 'tokens_cache_escrita', 'sessoes', 'commit_final', 'fora_de_jogo', 'versao', 'erro'];
const COLUNAS_RODADAS = ['alvo', 'rodada', 'ts', 'aprovados', 'total', 'falhas'];
const COLUNAS_CHAMADAS = ['alvo', 'n', 'inicio', 'fim', 'segundos', 'codigo', 'estourou', 'sessao', 'turnos', 'api_ms', 'custo_usd', 'commit', 'subtipo'];

const minutos = (a, b) => (a && b ? ((b.getTime() - a.getTime()) / 60_000).toFixed(2) : '');

function matarArvore(pid) {
  try {
    execFileSync('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore' });
  } catch {
    // o processo ja tinha saido
  }
}

function rodarClaude(args, limiteMs) {
  return new Promise((resolve) => {
    const filho = spawn('claude', args, { cwd: ARENA, env: ambienteDoClaude(), stdio: ['ignore', 'pipe', 'pipe'] });
    let saida = '';
    let erros = '';
    let estourou = false;
    filho.stdout.on('data', (d) => { saida += d; });
    filho.stderr.on('data', (d) => { erros += d; });
    const relogio = setTimeout(() => { estourou = true; matarArvore(filho.pid); }, Math.max(limiteMs, 1_000));
    filho.on('close', (codigo) => {
      clearTimeout(relogio);
      resolve({ codigo, saida, erros, estourou });
    });
  });
}

function lerJson(texto) {
  try {
    return JSON.parse(texto.trim());
  } catch {
    return null;
  }
}

function commitarForaDoJogo(alvo) {
  const linhas = git(ARENA, ['status', '--porcelain', '--untracked-files=all']).split('\n').filter(Boolean);
  const caminhosSoltos = linhas.map((l) => l.slice(3).replace(/^"|"$/g, '')).filter((p) => !p.startsWith('dados/') && !p.startsWith('jogo/'));
  if (caminhosSoltos.length === 0) return [];
  git(ARENA, ['add', '-A', '--', ...caminhosSoltos]);
  git(ARENA, ['commit', '-q', '-m', `ia: fora de jogo ${alvo}`, '--author', AUTOR_IA, '--', ...caminhosSoltos]);
  return caminhosSoltos;
}

function copiarTranscricoes(alvo, sessoes) {
  const pasta = join(homedir(), '.claude', 'projects', pastaDeProjetoClaude(ARENA));
  const destino = join(ARQ.transcricoes, alvo);
  mkdirSync(destino, { recursive: true });
  for (const sessao of sessoes) {
    const arquivo = join(pasta, `${sessao}.jsonl`);
    if (existsSync(arquivo)) cpSync(arquivo, join(destino, `${sessao}.jsonl`));
    const sub = join(pasta, sessao);
    if (existsSync(sub)) cpSync(sub, join(destino, sessao), { recursive: true });
  }
}

async function avaliarRodada(alvo, itens) {
  const resultados = await rodarTestes(join(c.bateria, `${alvo}.test.mjs`), c.jogo);
  const falhas = itens.automaticos.filter((item) => resultados.get(item) !== true);
  return { falhas, aprovados: itens.automaticos.length - falhas.length };
}

async function rodarAlvo(alvo) {
  if (!ALVOS.includes(alvo)) throw new Error(`alvo desconhecido: ${alvo}`);
  const ramo = `ia/${alvo}`;
  if (existeRef(ARENA, ramo)) throw new Error(`o ramo ${ramo} já existe`);
  if (ramoAtual(ARENA) !== 'main') throw new Error('o arena precisa estar no ramo main');
  if (temMudancas(ARENA, 'jogo')) throw new Error('há mudanças em jogo/ no main');
  const itens = lerItens(join(c.bateria, `${alvo}.itens.json`));
  const versao = execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim();
  git(ARENA, ['switch', '-q', '-c', ramo, BASE]);
  const inicio = new Date();
  console.log(`[${alvo}] inicio ${inicio.toISOString()}`);
  let sessao = null;
  let entrega = null;
  let fim = null;
  let situacao = 'concluida';
  let erro = '';
  let rodadas = 0;
  let acertoEntrega = '';
  let foraDoJogo = [];
  const sessoes = new Set();
  const soma = { turnos: 0, apiMs: 0, custo: 0, entrada: 0, saida: 0, cacheLeitura: 0, cacheEscrita: 0, chamadas: 0 };
  let prompt = `Implemente o módulo descrito em docs/especificacoes/${alvo}.md. ${AVISO}`;
  try {
    for (;;) {
      const resta = LIMITE_MIN * 60_000 - (Date.now() - inicio.getTime());
      if (resta <= 0) {
        situacao = 'limite';
        break;
      }
      soma.chamadas += 1;
      const n = soma.chamadas;
      const args = ['-p', prompt, '--output-format', 'json', ...argumentosDoClaude(c)];
      if (sessao) args.push('--resume', sessao);
      args.push('--allowedTools', ...PERMITIDOS);
      const t0 = new Date();
      const r = await rodarClaude(args, resta);
      const t1 = new Date();
      writeFileSync(join(ARQ.respostas, `${alvo}-${n}.json`), r.saida, 'utf8');
      if (r.erros.trim()) writeFileSync(join(ARQ.respostas, `${alvo}-${n}.stderr.txt`), r.erros, 'utf8');
      const json = lerJson(r.saida);
      const commit = commitarCaminho(ARENA, 'jogo', `ia: resposta ${n} ${alvo}`, { autor: AUTOR_IA }) ?? '';
      if (json?.session_id) sessoes.add(json.session_id);
      soma.turnos += json?.num_turns ?? 0;
      soma.apiMs += json?.duration_api_ms ?? 0;
      soma.custo += json?.total_cost_usd ?? 0;
      soma.entrada += json?.usage?.input_tokens ?? 0;
      soma.saida += json?.usage?.output_tokens ?? 0;
      soma.cacheLeitura += json?.usage?.cache_read_input_tokens ?? 0;
      soma.cacheEscrita += json?.usage?.cache_creation_input_tokens ?? 0;
      anexarCsv(ARQ.chamadas, COLUNAS_CHAMADAS, {
        alvo, n, inicio: t0.toISOString(), fim: t1.toISOString(), segundos: ((t1 - t0) / 1000).toFixed(1),
        codigo: r.codigo, estourou: r.estourou ? 'sim' : 'nao', sessao: json?.session_id ?? '', turnos: json?.num_turns ?? '',
        api_ms: json?.duration_api_ms ?? '', custo_usd: json?.total_cost_usd ?? '', commit, subtipo: json?.subtype ?? '',
      });
      console.log(`[${alvo}] chamada ${n}: ${((t1 - t0) / 60_000).toFixed(1)} min, ${json?.num_turns ?? '?'} turnos, ${json?.subtype ?? 'sem json'}`);
      if (r.estourou) {
        situacao = 'limite';
        break;
      }
      if (!json || json.is_error || r.codigo !== 0) {
        situacao = 'erro';
        erro = String(json?.result ?? r.erros ?? '').slice(0, 300).replace(/\s+/g, ' ');
        break;
      }
      sessao = json.session_id;
      if (!entrega) entrega = t1;
      const { falhas, aprovados } = await avaliarRodada(alvo, itens);
      rodadas += 1;
      if (rodadas === 1) acertoEntrega = aprovados;
      anexarCsv(ARQ.rodadas, COLUNAS_RODADAS, { alvo, rodada: rodadas, ts: new Date().toISOString(), aprovados, total: itens.automaticos.length, falhas: falhas.join(' | ') });
      console.log(`[${alvo}] rodada ${rodadas}: ${aprovados}/${itens.automaticos.length}`);
      if (falhas.length === 0) {
        fim = new Date();
        break;
      }
      prompt = `A avaliação reprovou estes itens:\n${falhas.map((f) => `- ${f}`).join('\n')}\nCorrija o módulo. ${AVISO}`;
    }
    if (situacao === 'limite') {
      fim = new Date();
      if (entrega) {
        const { falhas, aprovados } = await avaliarRodada(alvo, itens);
        rodadas += 1;
        anexarCsv(ARQ.rodadas, COLUNAS_RODADAS, { alvo, rodada: rodadas, ts: fim.toISOString(), aprovados, total: itens.automaticos.length, falhas: falhas.join(' | ') });
      }
    }
  } catch (falha) {
    situacao = 'erro';
    erro = String(falha?.message ?? falha).slice(0, 300).replace(/\s+/g, ' ');
  } finally {
    commitarCaminho(ARENA, 'jogo', `ia: sobras ${alvo}`, { autor: AUTOR_IA });
    foraDoJogo = commitarForaDoJogo(alvo);
    const commitFinal = git(ARENA, ['rev-parse', 'HEAD']);
    git(ARENA, ['switch', '-q', 'main']);
    copiarTranscricoes(alvo, sessoes);
    anexarCsv(ARQ.resultados, COLUNAS_RESULTADOS, {
      alvo, situacao, inicio: inicio.toISOString(), entrega: entrega?.toISOString() ?? '', fim: fim?.toISOString() ?? '',
      te_min: minutos(inicio, entrega), tc_min: minutos(entrega, fim), t_min: minutos(inicio, fim),
      rodadas, acerto_entrega: acertoEntrega, total_auto: itens.automaticos.length, chamadas: soma.chamadas, turnos: soma.turnos,
      api_min: (soma.apiMs / 60_000).toFixed(2), custo_usd: soma.custo.toFixed(4), tokens_entrada: soma.entrada, tokens_saida: soma.saida,
      tokens_cache_leitura: soma.cacheLeitura, tokens_cache_escrita: soma.cacheEscrita, sessoes: [...sessoes].join(' '),
      commit_final: commitFinal, fora_de_jogo: foraDoJogo.join(' '), versao, erro,
    });
    console.log(`[${alvo}] ${situacao}: ${minutos(inicio, fim) || '?'} min, ${rodadas} rodada(s), acerto na entrega ${acertoEntrega}/${itens.automaticos.length}`);
  }
  return situacao;
}

function jaFeitos() {
  if (!existsSync(ARQ.resultados)) return new Set();
  return new Set(lerCsv(ARQ.resultados).filter((l) => l.situacao !== 'erro').map((l) => l.alvo));
}

mkdirSync(ARQ.respostas, { recursive: true });
mkdirSync(ARQ.transcricoes, { recursive: true });
const pedidos = process.argv.slice(2);
const lista = pedidos.length === 1 && pedidos[0] === 'todos' ? ALVOS : pedidos;
if (lista.length === 0) {
  console.log('uso: node rodar.mjs <alvo...> | todos');
  process.exit(1);
}
const TRAVA = join(AQUI, 'fila.lock');
if (existsSync(TRAVA)) {
  const pid = Number(readFileSync(TRAVA, 'utf8'));
  let vivo = false;
  try {
    process.kill(pid, 0);
    vivo = true;
  } catch {
    vivo = false;
  }
  if (vivo) {
    console.log(`já existe uma fila rodando (pid ${pid})`);
    process.exit(1);
  }
}
writeFileSync(TRAVA, String(process.pid), 'utf8');
process.on('exit', () => {
  try {
    if (readFileSync(TRAVA, 'utf8') === String(process.pid)) rmSync(TRAVA);
  } catch {
    // trava ja removida
  }
});
const feitos = jaFeitos();
for (const alvo of lista) {
  if (feitos.has(alvo)) {
    console.log(`[${alvo}] já feito, pulando`);
    continue;
  }
  const situacao = await rodarAlvo(alvo);
  if (situacao === 'erro') {
    console.log('Parando a fila por causa do erro.');
    process.exitCode = 1;
    break;
  }
}
console.log('fila encerrada');
