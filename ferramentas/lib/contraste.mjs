export const CORES_POR_NOME = new Map([
  'aliceblue:f0f8ff', 'antiquewhite:faebd7', 'aqua:00ffff', 'aquamarine:7fffd4', 'azure:f0ffff', 'beige:f5f5dc', 'bisque:ffe4c4', 'black:000000',
  'blanchedalmond:ffebcd', 'blue:0000ff', 'blueviolet:8a2be2', 'brown:a52a2a', 'burlywood:deb887', 'cadetblue:5f9ea0', 'chartreuse:7fff00', 'chocolate:d2691e',
  'coral:ff7f50', 'cornflowerblue:6495ed', 'cornsilk:fff8dc', 'crimson:dc143c', 'cyan:00ffff', 'darkblue:00008b', 'darkcyan:008b8b', 'darkgoldenrod:b8860b',
  'darkgray:a9a9a9', 'darkgreen:006400', 'darkgrey:a9a9a9', 'darkkhaki:bdb76b', 'darkmagenta:8b008b', 'darkolivegreen:556b2f', 'darkorange:ff8c00', 'darkorchid:9932cc',
  'darkred:8b0000', 'darksalmon:e9967a', 'darkseagreen:8fbc8f', 'darkslateblue:483d8b', 'darkslategray:2f4f4f', 'darkslategrey:2f4f4f', 'darkturquoise:00ced1', 'darkviolet:9400d3',
  'deeppink:ff1493', 'deepskyblue:00bfff', 'dimgray:696969', 'dimgrey:696969', 'dodgerblue:1e90ff', 'firebrick:b22222', 'floralwhite:fffaf0', 'forestgreen:228b22',
  'fuchsia:ff00ff', 'gainsboro:dcdcdc', 'ghostwhite:f8f8ff', 'gold:ffd700', 'goldenrod:daa520', 'gray:808080', 'green:008000', 'greenyellow:adff2f',
  'grey:808080', 'honeydew:f0fff0', 'hotpink:ff69b4', 'indianred:cd5c5c', 'indigo:4b0082', 'ivory:fffff0', 'khaki:f0e68c', 'lavender:e6e6fa',
  'lavenderblush:fff0f5', 'lawngreen:7cfc00', 'lemonchiffon:fffacd', 'lightblue:add8e6', 'lightcoral:f08080', 'lightcyan:e0ffff', 'lightgoldenrodyellow:fafad2', 'lightgray:d3d3d3',
  'lightgreen:90ee90', 'lightgrey:d3d3d3', 'lightpink:ffb6c1', 'lightsalmon:ffa07a', 'lightseagreen:20b2aa', 'lightskyblue:87cefa', 'lightslategray:778899', 'lightslategrey:778899',
  'lightsteelblue:b0c4de', 'lightyellow:ffffe0', 'lime:00ff00', 'limegreen:32cd32', 'linen:faf0e6', 'magenta:ff00ff', 'maroon:800000', 'mediumaquamarine:66cdaa',
  'mediumblue:0000cd', 'mediumorchid:ba55d3', 'mediumpurple:9370db', 'mediumseagreen:3cb371', 'mediumslateblue:7b68ee', 'mediumspringgreen:00fa9a', 'mediumturquoise:48d1cc', 'mediumvioletred:c71585',
  'midnightblue:191970', 'mintcream:f5fffa', 'mistyrose:ffe4e1', 'moccasin:ffe4b5', 'navajowhite:ffdead', 'navy:000080', 'oldlace:fdf5e6', 'olive:808000',
  'olivedrab:6b8e23', 'orange:ffa500', 'orangered:ff4500', 'orchid:da70d6', 'palegoldenrod:eee8aa', 'palegreen:98fb98', 'paleturquoise:afeeee', 'palevioletred:db7093',
  'papayawhip:ffefd5', 'peachpuff:ffdab9', 'peru:cd853f', 'pink:ffc0cb', 'plum:dda0dd', 'powderblue:b0e0e6', 'purple:800080', 'rebeccapurple:663399',
  'red:ff0000', 'rosybrown:bc8f8f', 'royalblue:4169e1', 'saddlebrown:8b4513', 'salmon:fa8072', 'sandybrown:f4a460', 'seagreen:2e8b57', 'seashell:fff5ee',
  'sienna:a0522d', 'silver:c0c0c0', 'skyblue:87ceeb', 'slateblue:6a5acd', 'slategray:708090', 'slategrey:708090', 'snow:fffafa', 'springgreen:00ff7f',
  'steelblue:4682b4', 'tan:d2b48c', 'teal:008080', 'thistle:d8bfd8', 'tomato:ff6347', 'turquoise:40e0d0', 'violet:ee82ee', 'wheat:f5deb3',
  'white:ffffff', 'whitesmoke:f5f5f5', 'yellow:ffff00', 'yellowgreen:9acd32',
].map((item) => item.split(':')));

const HEX = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RGB = [
  /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+%?)\s*)?\)$/i,
  /^rgba?\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*(?:\/\s*([\d.]+%?)\s*)?\)$/i,
];
const HSL = [
  /^hsla?\(\s*([\d.]+)(?:deg)?\s*,\s*([\d.]+)%\s*,\s*([\d.]+)%\s*(?:,\s*([\d.]+%?)\s*)?\)$/i,
  /^hsla?\(\s*([\d.]+)(?:deg)?\s+([\d.]+)%\s+([\d.]+)%\s*(?:\/\s*([\d.]+%?)\s*)?\)$/i,
];

function alfa(texto) {
  if (texto === undefined) return 1;
  return texto.endsWith('%') ? Number(texto.slice(0, -1)) / 100 : Number(texto);
}

function hslParaRgb(matiz, saturacao, luz) {
  const k = (n) => (n + matiz / 30) % 12;
  const a = saturacao * Math.min(luz, 1 - luz);
  const canal = (n) => 255 * (luz - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1)));
  return { r: canal(0), g: canal(8), b: canal(4) };
}

const primeiroAchado = (padroes, valor) => padroes.map((p) => p.exec(valor)).find(Boolean);

export function lerCor(texto) {
  const valor = String(texto ?? '').trim();
  const porNome = CORES_POR_NOME.get(valor.toLowerCase());
  if (porNome) return lerCor(`#${porNome}`);
  const hex = HEX.exec(valor);
  if (hex) {
    const digitos = hex[1].length <= 4 ? [...hex[1]].map((d) => d + d).join('') : hex[1];
    const canal = (i) => parseInt(digitos.slice(i, i + 2), 16);
    return { r: canal(0), g: canal(2), b: canal(4), a: digitos.length === 8 ? canal(6) / 255 : 1 };
  }
  const rgb = primeiroAchado(RGB, valor);
  if (rgb) return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: alfa(rgb[4]) };
  const hsl = primeiroAchado(HSL, valor);
  if (hsl) return { ...hslParaRgb(Number(hsl[1]) % 360, Number(hsl[2]) / 100, Number(hsl[3]) / 100), a: alfa(hsl[4]) };
  return null;
}

export function sobrepor(cor, fundo) {
  const misturar = (canal) => cor.a * cor[canal] + (1 - cor.a) * fundo[canal];
  return { r: misturar('r'), g: misturar('g'), b: misturar('b'), a: 1 };
}

export function luminancia(cor) {
  const linear = (valor) => {
    const c = valor / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(cor.r) + 0.7152 * linear(cor.g) + 0.0722 * linear(cor.b);
}

function comoCor(valor) {
  const cor = typeof valor === 'string' ? lerCor(valor) : valor;
  if (!cor) throw new Error(`cor inválida: ${valor}`);
  return cor;
}

export function contraste(primeira, segunda) {
  const fundo = comoCor(segunda);
  const frente = comoCor(primeira);
  const visivel = frente.a < 1 ? sobrepor(frente, fundo) : frente;
  const [maior, menor] = [luminancia(visivel), luminancia(fundo)].sort((a, b) => b - a);
  return (maior + 0.05) / (menor + 0.05);
}

export function formatarContraste(valor) {
  return `${valor.toFixed(2).replace('.', ',')}:1`;
}

export function coresDaBase(fonte) {
  const bloco = /export const CORES = \{([\s\S]*?)\};/.exec(fonte);
  if (!bloco) return {};
  return Object.fromEntries([...bloco[1].matchAll(/(\w+):\s*'([^']*)'/g)].map((m) => [m[1], m[2]]));
}

export function coresNoCodigo(fonte, base = {}) {
  const achados = [];
  const anotar = (indice, origem, cor) => achados.push({ indice, origem, cor });
  for (const m of fonte.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![0-9a-zA-Z_-])/g)) anotar(m.index, m[0], lerCor(m[0]));
  for (const m of fonte.matchAll(/(?:rgba?|hsla?)\([^)]*\)/gi)) anotar(m.index, m[0], lerCor(m[0]));
  for (const m of fonte.matchAll(/(['"`])([a-zA-Z]+)\1/g)) anotar(m.index, m[2], CORES_POR_NOME.has(m[2].toLowerCase()) ? lerCor(m[2]) : null);
  for (const m of fonte.matchAll(/CORES\.(\w+)/g)) anotar(m.index, m[0], base[m[1]] === undefined ? null : lerCor(base[m[1]]));
  const vistos = new Set();
  return achados
    .filter((a) => a.cor !== null)
    .sort((a, b) => a.indice - b.indice)
    .filter((a) => !vistos.has(a.origem) && vistos.add(a.origem))
    .map(({ origem, cor }) => ({ origem, cor }));
}
