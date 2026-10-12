export const CORES = {
  fundo: '#1b1f2a',
  parede: '#66708a',
  jogador: '#f2c14e',
  jogadorPiscando: '#fff4d6',
  texto: '#f5f5f5',
  destaque: '#f2c14e',
  apagado: '#9aa3b5',
  painel: 'rgba(0, 0, 0, 0.6)',
};

export function limpar(ctx, largura, altura, cor = CORES.fundo) {
  ctx.fillStyle = cor;
  ctx.fillRect(0, 0, largura, altura);
}

export function retangulo(ctx, r, cor) {
  ctx.fillStyle = cor;
  ctx.fillRect(Math.round(r.x), Math.round(r.y), r.largura, r.altura);
}

export function contorno(ctx, r, cor, espessura = 2) {
  ctx.strokeStyle = cor;
  ctx.lineWidth = espessura;
  ctx.strokeRect(Math.round(r.x) - espessura, Math.round(r.y) - espessura, r.largura + espessura * 2, r.altura + espessura * 2);
}

export function texto(ctx, conteudo, x, y, { cor = CORES.texto, tamanho = 16, alinhamento = 'left' } = {}) {
  ctx.fillStyle = cor;
  ctx.font = `${tamanho}px monospace`;
  ctx.textAlign = alinhamento;
  ctx.textBaseline = 'top';
  ctx.fillText(String(conteudo), x, y);
}

export function jogadorPiscando(jogador) {
  return jogador.invulneravel > 0 && Math.floor(jogador.invulneravel * 10) % 2 === 0;
}

export function desenharMundo(ctx, mundo) {
  limpar(ctx, mundo.sala.larguraPx, mundo.sala.alturaPx);
  for (const parede of mundo.sala.paredes) retangulo(ctx, parede, CORES.parede);
  for (const entidade of mundo.entidades) entidade.desenhar?.(ctx, mundo);
  retangulo(ctx, mundo.jogador, jogadorPiscando(mundo.jogador) ? CORES.jogadorPiscando : CORES.jogador);
  for (const camada of mundo.camadasHud) camada.desenhar?.(ctx, mundo);
  mundo.avisos.forEach((aviso, i) => {
    texto(ctx, aviso.texto, mundo.sala.larguraPx / 2, 40 + i * 24, { alinhamento: 'center', cor: CORES.destaque, tamanho: 18 });
  });
}
