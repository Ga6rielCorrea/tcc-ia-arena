import { execFileSync } from 'node:child_process';

export const AUTOR_IA = 'claude-code <claude-code@experimento.invalid>';

export function git(raiz, args) {
  return execFileSync('git', args, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
}

export function existeRef(raiz, ref) {
  try {
    git(raiz, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]);
    return true;
  } catch {
    return false;
  }
}

export function ramoAtual(raiz) {
  return git(raiz, ['branch', '--show-current']);
}

export function temMudancas(raiz, caminho) {
  return git(raiz, ['status', '--porcelain', '--untracked-files=all', '--', caminho]) !== '';
}

export function criarRamo(raiz, ramo, pontoDePartida) {
  git(raiz, ['switch', '-q', '-c', ramo, pontoDePartida]);
}

export function trocarRamo(raiz, ramo) {
  git(raiz, ['switch', '-q', ramo]);
}

export function commitarCaminho(raiz, caminho, mensagem, { autor = null } = {}) {
  git(raiz, ['add', '-A', '--', caminho]);
  try {
    git(raiz, ['diff', '--cached', '--quiet', '--', caminho]);
    return null;
  } catch {
    const args = ['commit', '-q', '-m', mensagem];
    if (autor) args.push('--author', autor);
    args.push('--', caminho);
    git(raiz, args);
    return git(raiz, ['rev-parse', 'HEAD']);
  }
}

export function commitAtual(raiz) {
  return git(raiz, ['rev-parse', 'HEAD']);
}

export function criarEtiqueta(raiz, nome, alvo = 'HEAD') {
  git(raiz, ['tag', nome, alvo]);
}

export function arquivosAlterados(raiz, de, ate) {
  const saida = git(raiz, ['diff', '--name-only', `${de}..${ate}`]);
  return saida === '' ? [] : saida.split('\n');
}
