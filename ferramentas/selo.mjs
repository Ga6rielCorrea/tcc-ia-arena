import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { ehPrincipal, executarCli } from './lib/cli.mjs';

function listarArquivos(pasta) {
  const encontrados = [];
  const visitar = (dir) => {
    for (const nome of readdirSync(dir)) {
      const caminho = join(dir, nome);
      if (statSync(caminho).isDirectory()) visitar(caminho);
      else encontrados.push(caminho);
    }
  };
  visitar(pasta);
  return encontrados;
}

export function calcularSelo(pasta) {
  const arquivos = listarArquivos(pasta)
    .map((arquivo) => ({ arquivo, relativo: relative(pasta, arquivo).split(sep).join('/') }))
    .sort((x, y) => (x.relativo < y.relativo ? -1 : x.relativo > y.relativo ? 1 : 0));
  const total = createHash('sha256');
  for (const { arquivo, relativo } of arquivos) {
    const hash = createHash('sha256').update(readFileSync(arquivo)).digest('hex');
    total.update(`${relativo}\0${hash}\n`);
  }
  return { selo: total.digest('hex'), arquivos: arquivos.length };
}

if (ehPrincipal(import.meta.url)) executarCli(() => {
  const [pasta, esperado] = process.argv.slice(2);
  if (!pasta) throw new Error('uso: node ferramentas/selo.mjs <pasta> [selo-esperado]');
  const { selo, arquivos } = calcularSelo(pasta);
  console.log(`${selo}  (${arquivos} arquivos)`);
  if (esperado && esperado !== selo) throw new Error('o selo NÃO confere: a pasta mudou');
  if (esperado) console.log('O selo confere.');
});
