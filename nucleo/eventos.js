export function criarEventos() {
  const ouvintes = new Map();
  return {
    ouvir(nome, fn) {
      if (!ouvintes.has(nome)) ouvintes.set(nome, new Set());
      ouvintes.get(nome).add(fn);
      return () => ouvintes.get(nome)?.delete(fn);
    },
    emitir(nome, dados) {
      for (const fn of [...(ouvintes.get(nome) ?? [])]) fn(dados);
    },
    limpar() {
      ouvintes.clear();
    },
  };
}
