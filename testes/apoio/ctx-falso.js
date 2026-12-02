export function criarCtxFalso({ largura = 640, altura = 480 } = {}) {
  const chamadas = [];
  const alvo = { canvas: { width: largura, height: altura }, chamadas };
  return new Proxy(alvo, {
    get(objeto, prop) {
      if (typeof prop === 'symbol' || prop === 'then') return undefined;
      if (prop in objeto) return objeto[prop];
      if (prop === 'measureText') return (t) => ({ width: String(t).length * 8 });
      return (...args) => { chamadas.push({ metodo: prop, args }); };
    },
    set(objeto, prop, valor) {
      objeto[prop] = valor;
      chamadas.push({ propriedade: String(prop), valor });
      return true;
    },
  });
}

export function textosDesenhados(ctx) {
  return ctx.chamadas.filter((c) => c.metodo === 'fillText').map((c) => c.args[0]);
}
