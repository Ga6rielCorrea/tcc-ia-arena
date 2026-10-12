export function criarGerenciadorDeCenas() {
  const pilha = [];
  const topo = () => pilha[pilha.length - 1];
  return {
    atual: topo,
    tamanho: () => pilha.length,
    trocar(cena) {
      while (pilha.length > 0) pilha.pop().aoSair?.();
      pilha.push(cena);
      cena.aoEntrar?.();
    },
    empilhar(cena) {
      topo()?.aoCobrir?.();
      pilha.push(cena);
      cena.aoEntrar?.();
    },
    desempilhar() {
      if (pilha.length <= 1) return undefined;
      const saiu = pilha.pop();
      saiu.aoSair?.();
      topo()?.aoDescobrir?.();
      return saiu;
    },
    atualizar(dt, teclado) {
      topo()?.atualizar?.(dt, teclado);
    },
    desenhar(ctx) {
      for (const cena of [...pilha]) cena.desenhar?.(ctx);
    },
  };
}
