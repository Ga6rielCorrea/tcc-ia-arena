export function criarArmazenamento(backend, prefixo = 'arena:') {
  return {
    ler(chave) {
      let bruto = null;
      try {
        bruto = backend.getItem(prefixo + chave);
      } catch {
        return null;
      }
      if (bruto === null || bruto === undefined) return null;
      try {
        return JSON.parse(bruto);
      } catch {
        return null;
      }
    },
    gravar(chave, valor) {
      try {
        backend.setItem(prefixo + chave, JSON.stringify(valor));
        return true;
      } catch {
        return false;
      }
    },
    remover(chave) {
      try {
        backend.removeItem(prefixo + chave);
        return true;
      } catch {
        return false;
      }
    },
  };
}

export function criarArmazenamentoEmMemoria(inicial = {}) {
  const bruto = new Map(Object.entries(inicial));
  const backend = {
    bruto,
    getItem: (k) => (bruto.has(k) ? bruto.get(k) : null),
    setItem: (k, v) => { bruto.set(k, String(v)); },
    removeItem: (k) => { bruto.delete(k); },
  };
  return { ...criarArmazenamento(backend), backend };
}
