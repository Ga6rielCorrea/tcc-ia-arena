import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const ARENA = 'C:\\Users\\gabri\\Documents\\arena';
const SAIDA = join(import.meta.dirname, 'sorteio.txt');
if (existsSync(SAIDA)) throw new Error('o sorteio já foi feito; veja sorteio.txt');
const { sortear } = await import(pathToFileURL(join(ARENA, 'ferramentas', 'sorteio.mjs')).href);
const pasta = join(ARENA, 'docs', 'especificacoes');
const hash = createHash('sha256');
for (const nome of readdirSync(pasta).filter((n) => n.endsWith('.md')).sort()) hash.update(nome).update(readFileSync(join(pasta, nome)));
const hex = hash.digest('hex');
const semente = Number.parseInt(hex.slice(0, 8), 16);
const linhas = sortear(semente);
const texto = [
  `feito_em=${new Date().toISOString()} (antes de qualquer resultado da fila da IA; o P0 e piloto e fica fora)`,
  `sha256_das_14_especificacoes=${hex} (nomes em ordem alfabetica + conteudo de docs/especificacoes/*.md no commit 6d7e13c)`,
  `semente=${semente} (8 primeiros hexadecimais)`,
  'algoritmo=sortear() de ferramentas/sorteio.mjs (mulberry32), o mesmo do protocolo; so a origem da semente mudou (estimativas -> especificacoes)',
  'modulo feito a mao em cada par = gemeo_sem_ia; a IA faz os 14 modulos, entao cada modulo feito a mao tem a versao da IA do MESMO modulo',
  '',
  'posicao,par,gemeo_ia,gemeo_sem_ia',
  ...linhas.map((l) => `${l.posicao},${l.par},${l.gemeo_ia},${l.gemeo_sem_ia}`),
  '',
].join('\n');
writeFileSync(SAIDA, texto, 'utf8');
console.log(texto);
