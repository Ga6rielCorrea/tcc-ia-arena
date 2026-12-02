import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const ARENA = 'C:\\Users\\gabri\\Documents\\arena';
const BASE = '6d7e13c61cb7a660b329e7c1c9b9ba7fc025ed45';
const TRAVA_DA_FILA_IA = join(AQUI, '..', 'ia-autonoma', 'fila.lock');
const ALVOS = [
  'p0-moeda', 'p0-coracao', 'p1-patrulheiro', 'p1-perseguidor', 'p2-escudo', 'p2-turbo',
  'p3-menu-principal', 'p3-menu-pausa', 'p4-recordes', 'p4-configuracoes',
  'p5-painel-vida', 'p5-painel-tempo', 'p6-chaves-portas', 'p6-alavancas-grades',
];

const importar = (relativo) => import(pathToFileURL(join(ARENA, ...relativo.split('/'))).href);
const { rodarTestes, lerItens } = await importar('ferramentas/avaliar.mjs');
const { caminhos } = await importar('ferramentas/lib/caminhos.mjs');
const { commitarCaminho, existeRef, git, ramoAtual, temMudancas } = await importar('ferramentas/lib/git.mjs');
const { anexarCsv, lerCsv } = await importar('ferramentas/lib/csv.mjs');
const { apagarEstado, gravarEstado, lerEstado } = await importar('ferramentas/lib/estado.mjs');
const { criarPerguntador, perguntarNumero, perguntarOpcao } = await importar('ferramentas/lib/pergunta.mjs');
const { sessoesNoIntervalo } = await importar('ferramentas/transcricoes.mjs');

const c = caminhos(ARENA);
const ARQ = {
  estado: join(AQUI, 'tarefa-atual.json'),
  eventos: join(AQUI, 'eventos.csv'),
  rodadas: join(AQUI, 'rodadas.csv'),
};
const COLUNAS_EVENTOS = ['ts', 'alvo', 'evento', 'valor', 'commit', 'detalhe'];
const COLUNAS_RODADAS = ['ts', 'alvo', 'rodada', 'aprovados', 'total', 'falhas'];
const agora = () => new Date().toISOString();

function registrar(alvo, evento, extra = {}) {
  anexarCsv(ARQ.eventos, COLUNAS_EVENTOS, { ts: agora(), alvo, evento, ...extra });
}

function exigirTarefa() {
  const estado = lerEstado(ARQ.estado);
  if (!estado) throw new Error('nenhuma tarefa em andamento');
  return estado;
}

function filaDaIaRodando() {
  if (!existsSync(TRAVA_DA_FILA_IA)) return false;
  try {
    process.kill(Number(readFileSync(TRAVA_DA_FILA_IA, 'utf8')), 0);
    return true;
  } catch {
    return false;
  }
}

async function avaliarRodada(estado) {
  const perguntador = criarPerguntador();
  try {
    const rodada = estado.rodadas + 1;
    const commit = commitarCaminho(ARENA, 'jogo', `manual: rodada ${rodada} ${estado.alvo}`) ?? git(ARENA, ['rev-parse', 'HEAD']);
    const itens = lerItens(join(c.bateria, `${estado.alvo}.itens.json`));
    const resultados = await rodarTestes(join(c.bateria, `${estado.alvo}.test.mjs`), c.jogo);
    const linhas = itens.automaticos.map((item) => ({ item, ok: resultados.get(item) === true }));
    for (const item of itens.visuais) {
      const resposta = await perguntarOpcao(perguntador, `[visual] ${item} — confere no navegador? (s/n): `, ['s', 'n']);
      linhas.push({ item, ok: resposta === 's' });
    }
    const falhas = linhas.filter((l) => !l.ok).map((l) => l.item);
    anexarCsv(ARQ.rodadas, COLUNAS_RODADAS, { ts: agora(), alvo: estado.alvo, rodada, aprovados: linhas.length - falhas.length, total: linhas.length, falhas: falhas.join(' | ') });
    registrar(estado.alvo, 'avaliacao', { valor: `${linhas.length - falhas.length}/${linhas.length}`, commit });
    estado.rodadas = rodada;
    estado.ok = falhas.length === 0;
    gravarEstado(ARQ.estado, estado);
    console.log(`\nRodada ${rodada}: ${linhas.length - falhas.length} de ${linhas.length} itens aprovados.`);
    for (const f of falhas) console.log(`  FALHOU: ${f}`);
    console.log(estado.ok ? 'Tudo aprovado. Encerre com: fim' : 'Corrija e rode: avaliar');
  } finally {
    perguntador.fechar();
  }
}

const COMANDOS = {
  inicio([alvo]) {
    if (!ALVOS.includes(alvo)) throw new Error(`use um destes: ${ALVOS.join(', ')}`);
    if (lerEstado(ARQ.estado)) throw new Error('já existe uma tarefa em andamento (veja: status)');
    if (filaDaIaRodando()) throw new Error('a fila da IA ainda está rodando no arena; espere ela terminar');
    if (lerCsv(ARQ.eventos).some((e) => e.alvo === alvo && e.evento === 'fim')) throw new Error(`${alvo} já foi feito`);
    if (ramoAtual(ARENA) !== 'main') throw new Error('o arena precisa estar no ramo main');
    if (temMudancas(ARENA, 'jogo')) throw new Error('há mudanças em jogo/ no main; resolva antes');
    const ramo = `manual/${alvo}`;
    if (existeRef(ARENA, ramo)) throw new Error(`o ramo ${ramo} já existe`);
    git(ARENA, ['switch', '-q', '-c', ramo, BASE]);
    gravarEstado(ARQ.estado, { alvo, ramo, inicio: agora(), pausado: false, entregue: false, rodadas: 0, ok: false });
    registrar(alvo, 'inicio');
    console.log(`Tarefa ${alvo} iniciada, SEM IA: Claude Code fechado e IA do editor desligada.`);
    console.log(`Especificação: ${ARENA}\\docs\\especificacoes\\${alvo}.md`);
    console.log('Para ver no navegador: npm run jogo (na pasta do arena) e http://localhost:8080/?modulo=<nome>');
    console.log('O tempo não é exibido. Pausa: pausa / volta. Quando achar que terminou: entrega');
  },
  pausa() {
    const estado = exigirTarefa();
    if (estado.pausado) throw new Error('a tarefa já está pausada');
    estado.pausado = true;
    gravarEstado(ARQ.estado, estado);
    registrar(estado.alvo, 'pausa');
    console.log('Pausada. Para voltar: volta');
  },
  volta() {
    const estado = exigirTarefa();
    if (!estado.pausado) throw new Error('a tarefa não está pausada');
    estado.pausado = false;
    gravarEstado(ARQ.estado, estado);
    registrar(estado.alvo, 'volta');
    console.log('Retomada.');
  },
  async entrega() {
    const estado = exigirTarefa();
    if (estado.pausado) throw new Error('a tarefa está pausada; rode antes: volta');
    if (estado.entregue) throw new Error('a entrega já foi registrada; use: avaliar');
    const commit = commitarCaminho(ARENA, 'jogo', `manual: entrega ${estado.alvo}`) ?? '';
    estado.entregue = true;
    gravarEstado(ARQ.estado, estado);
    registrar(estado.alvo, 'entrega', { commit });
    await avaliarRodada(estado);
  },
  async avaliar() {
    const estado = exigirTarefa();
    if (estado.pausado) throw new Error('a tarefa está pausada; rode antes: volta');
    if (!estado.entregue) throw new Error('registre a entrega antes: entrega');
    await avaliarRodada(estado);
  },
  async fim() {
    const estado = exigirTarefa();
    if (!estado.ok) throw new Error('a última rodada não passou inteira; corrija e rode: avaliar');
    if (temMudancas(ARENA, 'jogo')) throw new Error('há mudanças depois da última avaliação; rode: avaliar');
    const ts = agora();
    const sessoes = sessoesNoIntervalo(c, estado.inicio, ts);
    const perguntador = criarPerguntador();
    let percebido;
    try {
      percebido = await perguntarNumero(perguntador, 'Quanto tempo você acha que esta tarefa levou, em minutos? ', { minimo: 1 });
    } finally {
      perguntador.fechar();
    }
    registrar(estado.alvo, 'fim', { commit: git(ARENA, ['rev-parse', 'HEAD']) });
    registrar(estado.alvo, 'percepcao-tempo', { valor: percebido });
    registrar(estado.alvo, 'auditoria-sem-ia', { valor: sessoes.length, detalhe: sessoes.join(' ') });
    git(ARENA, ['switch', '-q', 'main']);
    apagarEstado(ARQ.estado);
    if (sessoes.length > 0) console.log(`ATENÇÃO: ${sessoes.length} sessão(ões) do Claude Code no arena durante a tarefa. Anote o motivo.`);
    console.log(`Tarefa ${estado.alvo} encerrada.`);
  },
  status() {
    const estado = lerEstado(ARQ.estado);
    if (!estado) {
      console.log('Nenhuma tarefa em andamento.');
      return;
    }
    console.log(`Tarefa: ${estado.alvo} (${estado.pausado ? 'pausada' : 'em andamento'}${estado.entregue ? ', entregue' : ''}), rodadas: ${estado.rodadas}`);
  },
};

const [comando, ...args] = process.argv.slice(2);
const acao = COMANDOS[comando];
if (!acao) {
  console.log(`uso: node cronometro.mjs <${Object.keys(COMANDOS).join('|')}> [alvo]`);
  process.exit(1);
}
try {
  await acao(args);
} catch (erro) {
  console.error(`Erro: ${erro.message}`);
  process.exitCode = 1;
}
