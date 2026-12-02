export function textosComEstilo(ctx) {
  let cor = null;
  let alinhamento = 'start';
  const lidos = [];
  for (const chamada of ctx.chamadas) {
    if (chamada.propriedade === 'fillStyle') cor = chamada.valor;
    else if (chamada.propriedade === 'textAlign') alinhamento = chamada.valor;
    else if (chamada.metodo === 'fillText') {
      const [texto, x, y] = chamada.args;
      lidos.push({ texto: String(texto), x, y, cor, alinhamento });
    }
  }
  return lidos;
}
