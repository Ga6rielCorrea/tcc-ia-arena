import { spawnSync } from 'node:child_process';
import { ambienteDoClaude, argumentosDoClaude, configuracaoLocal, fixarReferencia, MODELO, MODO_PERMISSAO } from './ia.mjs';
import { caminhos } from './lib/caminhos.mjs';
import { ehPrincipal, executarCli } from './lib/cli.mjs';

const NOMES_DE_PLUGINS = /superpowers|zeus-toolkit|serena|context7|csharp-lsp/i;

export function acharInicio(saida) {
  for (const linha of saida.split(/\r?\n/)) {
    if (!linha.trim().startsWith('{')) continue;
    try {
      const registro = JSON.parse(linha);
      if (registro.type === 'system' && registro.subtype === 'init') return registro;
    } catch {
      continue;
    }
  }
  return null;
}

export function conferirInicio(inicio) {
  const problemas = [];
  if (inicio.model !== MODELO) problemas.push(`modelo ${inicio.model} (esperado ${MODELO})`);
  if (inicio.permissionMode !== undefined && inicio.permissionMode !== MODO_PERMISSAO) problemas.push(`modo de permissão ${inicio.permissionMode} (esperado ${MODO_PERMISSAO})`);
  const ferramentasMcp = (inicio.tools ?? []).map(String).filter((t) => t.startsWith('mcp__'));
  if (ferramentasMcp.length > 0) problemas.push(`ferramentas MCP presentes: ${ferramentasMcp.join(', ')}`);
  const servidores = (inicio.mcp_servers ?? []).map((s) => s?.name ?? String(s));
  if (servidores.length > 0) problemas.push(`servidores MCP presentes: ${servidores.join(', ')}`);
  const itens = [...(inicio.slash_commands ?? []), ...(inicio.skills ?? []), ...(inicio.plugins ?? []).map((p) => p?.name ?? p)].map(String);
  const pessoais = itens.filter((nome) => NOMES_DE_PLUGINS.test(nome));
  if (pessoais.length > 0) problemas.push(`itens de plugins pessoais presentes: ${pessoais.join(', ')}`);
  return problemas;
}

if (ehPrincipal(import.meta.url)) executarCli(() => {
  const c = caminhos();
  const local = configuracaoLocal(c);
  if (local) throw new Error(`existe ${local} (aprovações permanentes do Claude Code); apague o arquivo antes de conferir`);
  const versao = spawnSync('claude', ['--version'], { encoding: 'utf8' }).stdout.trim();
  const args = ['-p', 'Responda apenas: ok', '--output-format', 'stream-json', '--verbose', ...argumentosDoClaude(c)];
  const r = spawnSync('claude', args, { cwd: c.raiz, encoding: 'utf8', env: ambienteDoClaude(), timeout: 180_000 });
  const inicio = acharInicio(r.stdout ?? '');
  if (!inicio) {
    console.log((r.stdout ?? '').split(/\r?\n/).slice(0, 5).join('\n'));
    console.log(r.stderr ?? '');
    throw new Error('não encontrei a mensagem de início (system/init) na saída do Claude Code');
  }
  console.log(`Versão: ${versao}`);
  console.log(`Modelo: ${inicio.model}`);
  console.log(`Modo de permissão: ${inicio.permissionMode ?? '(não informado)'}`);
  console.log(`Ferramentas: ${(inicio.tools ?? []).join(', ')}`);
  console.log(`Campos da mensagem de início: ${Object.keys(inicio).join(', ')}`);
  const problemas = conferirInicio(inicio);
  if (problemas.length > 0) throw new Error(`a configuração NÃO está limpa:\n  - ${problemas.join('\n  - ')}`);
  const { anterior, registrada } = fixarReferencia(c, versao);
  if (anterior && anterior !== registrada) console.log(`A versão de referência mudou de ${anterior} para ${registrada}. Se o piloto já começou, registre um desvio em dados/desvios.md.`);
  console.log(`Configuração limpa conferida. Versão de referência do experimento: ${registrada}`);
});
