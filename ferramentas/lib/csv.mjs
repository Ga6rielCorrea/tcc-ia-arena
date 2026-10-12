import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

function escapar(valor) {
  if (valor === null || valor === undefined) return '';
  const texto = String(valor);
  return /[",;\n\r]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

export function linhaCsv(valores) {
  return valores.map(escapar).join(',');
}

export function analisarCsv(texto, separador = ',') {
  const linhas = [];
  let campo = '';
  let linha = [];
  let aspas = false;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto[i];
    if (aspas) {
      if (c === '"' && texto[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (c === '"') {
        aspas = false;
      } else {
        campo += c;
      }
    } else if (c === '"') {
      aspas = true;
    } else if (c === separador) {
      linha.push(campo);
      campo = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i += 1;
      linha.push(campo);
      linhas.push(linha);
      campo = '';
      linha = [];
    } else {
      campo += c;
    }
  }
  if (campo !== '' || linha.length > 0) {
    linha.push(campo);
    linhas.push(linha);
  }
  return linhas.filter((l) => !(l.length === 1 && l[0] === ''));
}

export function lerCsv(arquivo) {
  if (!existsSync(arquivo)) return [];
  const texto = readFileSync(arquivo, 'utf8').replace(/^\uFEFF/, '');
  const primeira = texto.split(/\r?\n/, 1)[0];
  const separador = primeira.includes(';') && !primeira.includes(',') ? ';' : ',';
  const [cabecalho, ...corpo] = analisarCsv(texto, separador);
  if (!cabecalho) return [];
  const colunas = cabecalho.map((c) => c.trim());
  return corpo.map((l) => Object.fromEntries(colunas.map((c, i) => [c, (l[i] ?? '').trim()])));
}

export function anexarCsv(arquivo, colunas, registro) {
  mkdirSync(dirname(arquivo), { recursive: true });
  if (!existsSync(arquivo)) writeFileSync(arquivo, `${linhaCsv(colunas)}\n`, 'utf8');
  appendFileSync(arquivo, `${linhaCsv(colunas.map((c) => registro[c]))}\n`, 'utf8');
}

export function gravarCsv(arquivo, colunas, registros) {
  mkdirSync(dirname(arquivo), { recursive: true });
  const linhas = [linhaCsv(colunas), ...registros.map((r) => linhaCsv(colunas.map((c) => r[c])))];
  writeFileSync(arquivo, `${linhas.join('\n')}\n`, 'utf8');
}

export function numero(valor) {
  const n = Number(String(valor ?? '').trim().replace(',', '.'));
  return String(valor ?? '').trim() === '' ? Number.NaN : n;
}
