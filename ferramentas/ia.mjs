import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';
import { commitarPendencias, promptSemResposta, registrarEventoIa } from './lib/commits.mjs';
import { lerEstado } from './lib/estado.mjs';

export const MODELO = 'claude-opus-5-5';
export const ESFORCO = 'high';
export const MODO_PERMISSAO = 'acceptEdits';

export function argumentosDoClaude(c) {
  return ['--model', MODELO, '--effort', ESFORCO, '--permission-mode', MODO_PERMISSAO, '--strict-mcp-config', '--mcp-config', join(c.raiz, 'ferramentas', 'mcp-vazio.json')];
}

export function ambienteDoClaude(base = process.env) {
  return { ...base, DISABLE_AUTOUPDATER: '1', CLAUDE_CODE_DISABLE_AUTO_MEMORY: '1', ENABLE_CLAUDEAI_MCP_SERVERS: 'false' };
}

export function conferirVersao(c, versao, relogio = () => new Date()) {
  if (!existsSync(c.ambiente)) {
    mkdirSync(dirname(c.ambiente), { recursive: true });
    writeFileSync(c.ambiente, `${JSON.stringify({ claude: versao, registradoEm: relogio().toISOString() }, null, 2)}\n`, 'utf8');
    return { mudou: false, registrada: versao };
  }
  const registrada = JSON.parse(readFileSync(c.ambiente, 'utf8')).claude;
  return { mudou: registrada !== versao, registrada };
}

export function exigirTarefaComIa(c) {
  const estado = lerEstado(c.estado);
  if (!estado) throw new Error('nenhuma tarefa em andamento: rode antes node ferramentas/registro.mjs inicio <par> <gemeo>');
  if (estado.condicao !== 'ia') throw new Error('a tarefa atual é SEM IA: o Claude Code não pode ser usado nela');
  if (estado.pausado) throw new Error('a tarefa está pausada; rode antes: node ferramentas/registro.mjs volta');
  return estado;
}

export function aoSairDoClaude(c, { ts = new Date().toISOString() } = {}) {
  const estado = lerEstado(c.estado);
  if (!estado || estado.condicao !== 'ia' || !promptSemResposta(c, estado)) return null;
  return commitarPendencias(c, estado, 'fim da sessao', { ts });
}

export function fixarReferencia(c, versao, relogio = () => new Date()) {
  const anterior = existsSync(c.ambiente) ? JSON.parse(readFileSync(c.ambiente, 'utf8')).claude ?? null : null;
  mkdirSync(dirname(c.ambiente), { recursive: true });
  writeFileSync(c.ambiente, `${JSON.stringify({ claude: versao, registradoEm: relogio().toISOString() }, null, 2)}\n`, 'utf8');
  return { anterior, registrada: versao };
}

export function configuracaoLocal(c) {
  const arquivo = join(c.raiz, '.claude', 'settings.local.json');
  return existsSync(arquivo) ? arquivo : null;
}

if (ehPrincipal(import.meta.url)) executarCli(async () => {
  const c = caminhos();
  const estado = exigirTarefaComIa(c);
  const versao = execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim();
  const { mudou, registrada } = conferirVersao(c, versao);
  registrarEventoIa(c, estado, { ts: new Date().toISOString(), evento: 'sessao', detalhe: versao });
  if (mudou) console.log(`ATENÇÃO: a versão do Claude Code mudou (${registrada} -> ${versao}). Registre um desvio em dados/desvios.md.`);
  const local = configuracaoLocal(c);
  if (local) console.log(`ATENÇÃO: existe ${local} (aprovações permanentes). Apague o arquivo e registre um desvio em dados/desvios.md.`);
  console.log(`Abrindo o Claude Code (${MODELO}, esforço ${ESFORCO}). Ao terminar, feche com /exit.`);
  const filho = spawn('claude', argumentosDoClaude(c), { cwd: c.raiz, stdio: 'inherit', env: ambienteDoClaude() });
  const codigo = await new Promise((resolve) => filho.on('exit', resolve));
  aoSairDoClaude(c);
  if (codigo) process.exitCode = codigo;
});
