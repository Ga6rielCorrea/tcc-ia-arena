export const PARES = [
  { par: 'p0', nome: 'Piloto', gemeos: ['moeda', 'coracao'], piloto: true },
  { par: 'p1', nome: 'Inimigos', gemeos: ['patrulheiro', 'perseguidor'] },
  { par: 'p2', nome: 'Power-ups', gemeos: ['escudo', 'turbo'] },
  { par: 'p3', nome: 'Menus', gemeos: ['menu-principal', 'menu-pausa'] },
  { par: 'p4', nome: 'Persistência', gemeos: ['recordes', 'configuracoes'] },
  { par: 'p5', nome: 'Painel', gemeos: ['painel-vida', 'painel-tempo'] },
  { par: 'p6', nome: 'Mecânica de sala', gemeos: ['chaves-portas', 'alavancas-grades'] },
];

export function buscarPar(par) {
  const encontrado = PARES.find((p) => p.par === par);
  if (!encontrado) throw new Error(`par desconhecido: ${par} (use ${PARES.map((p) => p.par).join(', ')})`);
  return encontrado;
}

export function buscarGemeo(par, gemeo) {
  const encontrado = buscarPar(par);
  if (!encontrado.gemeos.includes(gemeo)) throw new Error(`o par ${par} tem os gêmeos ${encontrado.gemeos.join(' e ')}, não ${gemeo}`);
  return { ...encontrado, gemeo, irmao: encontrado.gemeos.find((g) => g !== gemeo) };
}

export function proximoPar(par) {
  const i = PARES.findIndex((p) => p.par === par);
  return PARES[i + 1]?.par ?? null;
}
