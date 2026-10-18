const NOME_VALIDO = /^[a-z0-9-]+$/;

function caminhoDoModulo(nome) {
  if (!NOME_VALIDO.test(nome)) throw new Error(`nome de módulo inválido: ${nome}`);
  return `./modulos/${nome}.js`;
}

export function modulosParaCarregar(parametros, lista) {
  const sozinho = parametros.get('sozinho');
  if (sozinho !== null) return [caminhoDoModulo(sozinho)];
  const modulo = parametros.get('modulo');
  if (modulo === null) return [...lista];
  const caminho = caminhoDoModulo(modulo);
  return lista.includes(caminho) ? [...lista] : [...lista, caminho];
}
