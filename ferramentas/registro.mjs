import { execFileSync } from 'node:child_process';
import os from 'node:os';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { entregar, iniciarTarefa, pausar, situacao, voltar } from './lib/tarefa.mjs';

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
};

export async function executarComando(c, comando, args) {
  const acao = COMANDOS[comando];
  if (!acao) throw new Error(`comando desconhecido: ${comando ?? '(nenhum)'}. Use: ${Object.keys(COMANDOS).join(', ')}`);
  await acao(c, args);
}

if (ehPrincipal(import.meta.url)) executarCli(() => executarComando(caminhos(), process.argv[2], process.argv.slice(3)));
