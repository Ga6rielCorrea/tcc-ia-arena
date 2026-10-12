import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { avaliar } from './avaliar.mjs';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { criarPerguntador } from './lib/pergunta.mjs';
import { encerrarTarefa, entregar, exigirEstado, iniciarAlteracao, iniciarTarefa, pausar, registrarDefeito, situacao, vigiar, voltar } from './lib/tarefa.mjs';

export function ambiente() {
  const versao = (comando, args) => {
    try {
      return execFileSync(comando, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    } catch {
      return 'indisponivel';
    }
  };
  return JSON.stringify({
    node: process.version,
    git: versao('git', ['--version']),
    sistema: `${os.type()} ${os.release()}`,
    processador: os.cpus()[0]?.model ?? 'desconhecido',
    memoriaGb: Math.round(os.totalmem() / 2 ** 30),
  });
}

function abrirVigia() {
  if (process.platform !== 'win32') {
    console.log('Abra outro terminal e rode: node ferramentas/registro.mjs vigia');
    return;
  }
  const script = fileURLToPath(import.meta.url);
  spawn('cmd.exe', ['/c', `start "vigia do limite" "${process.execPath}" "${script}" vigia`], { detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref();
}

function avisarLimite(estado) {
  process.stdout.write('\u0007\n*** LIMITE DE TEMPO ATINGIDO ***\nRode: node ferramentas/registro.mjs limite\n');
  if (process.platform === 'win32') {
    const mensagem = `Limite de tempo atingido em ${estado.par} ${estado.gemeo}. Rode: node ferramentas/registro.mjs limite`;
    spawnSync('powershell.exe', ['-NoProfile', '-Command', `Add-Type -AssemblyName PresentationFramework; [void][System.Windows.MessageBox]::Show('${mensagem}', 'Experimento do TCC')`], { stdio: 'ignore' });
  }
}

async function comPerguntador(acao) {
  const perguntador = criarPerguntador();
  try {
    return await acao(perguntador);
  } finally {
    perguntador.fechar();
  }
}

const agora = () => new Date().toISOString();

const COMANDOS = {
  inicio(c, [par, gemeo]) {
    if (!par || !gemeo) throw new Error('uso: node ferramentas/registro.mjs inicio <par> <gemeo>');
    const estado = iniciarTarefa(c, { par, gemeo, ts: agora(), ambiente: ambiente() });
    console.log(`Tarefa ${par} ${gemeo} iniciada. Condição: ${estado.condicao === 'ia' ? 'COM IA' : 'SEM IA'}.`);
    console.log(`Especificação: docs/especificacoes/${par}-${gemeo}.md`);
    if (estado.condicao === 'ia') console.log('Abra o Claude Code com: node ferramentas/ia.mjs');
    else console.log('Não use nenhuma IA: Claude Code fechado e IA do editor desligada.');
    console.log('O tempo não é exibido. Ao terminar, rode: node ferramentas/registro.mjs entrega');
    abrirVigia();
  },
  pausa(c) {
    pausar(c, { ts: agora() });
    console.log('Tarefa pausada. Para voltar: node ferramentas/registro.mjs volta');
  },
  volta(c) {
    voltar(c, { ts: agora() });
    console.log('Tarefa retomada.');
  },
  entrega(c) {
    entregar(c, { ts: agora() });
    console.log('Entrega registrada. Agora rode: node ferramentas/avaliar.mjs');
  },
  status(c) {
    console.log(situacao(c));
  },
  async fim(c) {
    await comPerguntador((perguntador) => encerrarTarefa(c, { ts: agora(), perguntador }));
    console.log('Tarefa encerrada e cópia de segurança feita.');
  },
  async limite(c) {
    const estado = exigirEstado(c);
    if (estado.pausado) throw new Error('a tarefa está pausada; rode antes: node ferramentas/registro.mjs volta');
    if (!estado.entregue) entregar(c, { ts: agora() });
    await comPerguntador(async (perguntador) => {
      await avaliar({ c, perguntador });
      await encerrarTarefa(c, { ts: agora(), perguntador, motivo: 'limite' });
    });
    console.log('Tarefa encerrada pelo limite de tempo (não concluída).');
  },
  async vigia(c) {
    console.log('Vigiando o limite de tempo desta tarefa. O tempo não é mostrado. Esta janela fecha sozinha.');
    await vigiar(c, { avisar: avisarLimite });
  },
  alteracao(c, [par, gemeo]) {
    if (!par || !gemeo) throw new Error('uso: node ferramentas/registro.mjs alteracao <par> <gemeo>');
    iniciarAlteracao(c, { par, gemeo, ts: agora(), ambiente: ambiente() });
    const pedido = join(c.alteracoes, `${par}-${gemeo}.md`);
    console.log(`Alteração ${par} ${gemeo} iniciada: SEM IA, limite de 45 min. O tempo não é exibido.`);
    console.log(existsSync(pedido) ? `\n${readFileSync(pedido, 'utf8')}` : `Pedido de alteração: ${pedido}`);
    console.log('Ao terminar: node ferramentas/registro.mjs entrega e depois node ferramentas/avaliar.mjs');
    abrirVigia();
  },
  defeito(c, [par, gemeo, origem, ...descricao]) {
    registrarDefeito(c, { par, gemeo, origem, descricao: descricao.join(' '), ts: agora() });
    console.log('Defeito registrado em dados/defeitos.csv.');
  },
};

export async function executarComando(c, comando, args) {
  const acao = COMANDOS[comando];
  if (!acao) throw new Error(`comando desconhecido: ${comando ?? '(nenhum)'}. Use: ${Object.keys(COMANDOS).join(', ')}`);
  await acao(c, args);
}

if (ehPrincipal(import.meta.url)) executarCli(() => executarComando(caminhos(), process.argv[2], process.argv.slice(3)));
