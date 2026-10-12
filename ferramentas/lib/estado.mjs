import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function lerEstado(arquivo) {
  if (!existsSync(arquivo)) return null;
  return JSON.parse(readFileSync(arquivo, 'utf8'));
}

export function gravarEstado(arquivo, estado) {
  mkdirSync(dirname(arquivo), { recursive: true });
  writeFileSync(arquivo, `${JSON.stringify(estado, null, 2)}\n`, 'utf8');
}

export function apagarEstado(arquivo) {
  rmSync(arquivo, { force: true });
}
