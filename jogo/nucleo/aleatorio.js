export function criarAleatorio(semente = 1) {
  let estado = semente >>> 0;
  function proximo() {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    proximo,
    inteiro(min, max) {
      return min + Math.floor(proximo() * (max - min + 1));
    },
    escolher(lista) {
      if (lista.length === 0) return undefined;
      return lista[Math.floor(proximo() * lista.length)];
    },
  };
}
