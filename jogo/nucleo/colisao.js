export function retangulosSeTocam(a, b) {
  return a.x < b.x + b.largura && a.x + a.largura > b.x && a.y < b.y + b.altura && a.y + a.altura > b.y;
}

export function moverComColisao(retangulo, dx, dy, solidos) {
  const r = { x: retangulo.x + dx, y: retangulo.y, largura: retangulo.largura, altura: retangulo.altura };
  let bateuX = false;
  let bateuY = false;
  for (const s of solidos) {
    if (!retangulosSeTocam(r, s)) continue;
    if (dx > 0) r.x = s.x - r.largura;
    else if (dx < 0) r.x = s.x + s.largura;
    bateuX = true;
  }
  r.y += dy;
  for (const s of solidos) {
    if (!retangulosSeTocam(r, s)) continue;
    if (dy > 0) r.y = s.y - r.altura;
    else if (dy < 0) r.y = s.y + s.altura;
    bateuY = true;
  }
  return { x: r.x, y: r.y, bateuX, bateuY };
}
