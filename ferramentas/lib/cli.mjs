import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function ehPrincipal(urlDoModulo) {
  if (!process.argv[1]) return false;
  const chamado = resolve(process.argv[1]);
  const modulo = fileURLToPath(urlDoModulo);
  return process.platform === 'win32' ? chamado.toLowerCase() === modulo.toLowerCase() : chamado === modulo;
}

export function executarCli(principal) {
  Promise.resolve()
    .then(principal)
    .catch((erro) => {
      console.error(`Erro: ${erro.message}`);
      process.exitCode = 1;
    });
}
