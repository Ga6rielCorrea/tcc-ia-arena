import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { caminhos } from '../lib/caminhos.mjs';

export function lerEntrada(texto) {
  try {
    const dados = JSON.parse(texto);
    return dados && typeof dados === 'object' ? dados : {};
  } catch {
    return {};
  }
}

function lerEntradaPadrao() {
  try {
    return readFileSync(0, 'utf8');
  } catch {
    return '';
  }
}

export function executarGancho(acao) {
  try {
    acao(lerEntrada(lerEntradaPadrao()));
  } catch (erro) {
    try {
      const { errosGanchos } = caminhos();
      mkdirSync(dirname(errosGanchos), { recursive: true });
      appendFileSync(errosGanchos, `${new Date().toISOString()} ${erro?.stack ?? erro}\n`, 'utf8');
    } catch {
      process.exitCode = 0;
    }
  }
  process.exitCode = 0;
}
