import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const RAIZ = process.env.JOGO_RAIZ;
if (!RAIZ) throw new Error('JOGO_RAIZ não está definido: rode a bateria pela ferramenta de avaliação');

const endereco = (relativo) => pathToFileURL(join(RAIZ, relativo)).href;
const { criarTeclado } = await import(endereco('nucleo/teclado.js'));

export const QUADRO = 1 / 60;

export const quadros = (segundos) => Math.round(segundos * 60);

export const doNucleo = (arquivo) => import(endereco(`nucleo/${arquivo}`));

export const doModulo = (nome) => import(endereco(`modulos/${nome}.js`));

export function tecladoVazio() {
  return criarTeclado();
}

export function segurando(...codigos) {
  const teclado = criarTeclado();
  for (const codigo of codigos) teclado.pressionar(codigo);
  return teclado;
}

export function passar(mundo, segundos, teclado = tecladoVazio()) {
  for (let i = 0; i < quadros(segundos); i += 1) {
    mundo.atualizar(QUADRO, teclado);
    teclado.fimDoQuadro();
  }
}

export function passarJogo(jogo, segundos) {
  for (let i = 0; i < quadros(segundos); i += 1) jogo.atualizar(QUADRO);
}

export function apertar(jogo, ...codigos) {
  for (const codigo of codigos) {
    jogo.teclado.pressionar(codigo);
    jogo.atualizar(QUADRO);
    jogo.teclado.soltar(codigo);
  }
}

const DEVOLVEM_OBJETO = {
  createLinearGradient: () => ({ addColorStop() {} }),
  createRadialGradient: () => ({ addColorStop() {} }),
  createConicGradient: () => ({ addColorStop() {} }),
  createPattern: () => ({ setTransform() {} }),
};

export function criarContexto({ largura = 640, altura = 480 } = {}) {
  const chamadas = [];
  const alvo = { canvas: { width: largura, height: altura }, chamadas };
  return new Proxy(alvo, {
    get(objeto, propriedade) {
      if (typeof propriedade === 'symbol' || propriedade === 'then') return undefined;
      if (propriedade in objeto) return objeto[propriedade];
      if (propriedade === 'measureText') return (texto) => ({ width: String(texto).length * 8 });
      return (...args) => {
        chamadas.push({ metodo: propriedade, args });
        return Object.hasOwn(DEVOLVEM_OBJETO, propriedade) ? DEVOLVEM_OBJETO[propriedade]() : undefined;
      };
    },
    set(objeto, propriedade, valor) {
      objeto[propriedade] = valor;
      chamadas.push({ propriedade: String(propriedade), valor });
      return true;
    },
  });
}

const PROPRIEDADES_DE_TEXTO = { fillStyle: 'cor', textAlign: 'alinhamento', font: 'fonte', globalAlpha: 'opacidade' };

export function textosDasChamadas(chamadas) {
  const pilha = [];
  let estado = { cor: undefined, alinhamento: 'start', fonte: undefined, opacidade: 1 };
  const lidos = [];
  for (const chamada of chamadas) {
    if (chamada.propriedade in PROPRIEDADES_DE_TEXTO) {
      estado = { ...estado, [PROPRIEDADES_DE_TEXTO[chamada.propriedade]]: chamada.valor };
    } else if (chamada.metodo === 'save') {
      pilha.push(estado);
    } else if (chamada.metodo === 'restore') {
      estado = pilha.pop() ?? estado;
    } else if (chamada.metodo === 'fillText' && estado.opacidade > 0 && estado.cor !== 'transparent') {
      const [texto, x, y] = chamada.args;
      lidos.push({ texto: String(texto), x, y, cor: estado.cor, alinhamento: estado.alinhamento, fonte: estado.fonte });
    }
  }
  return lidos;
}

export function textos(desenhavel, ...args) {
  const ctx = criarContexto();
  desenhavel.desenhar(ctx, ...args);
  return textosDasChamadas(ctx.chamadas);
}

export function textosDaCena(jogo) {
  return textos(jogo.cenas.atual());
}

export function textosDasCamadas(mundo) {
  const ctx = criarContexto();
  for (const camada of mundo.camadasHud) camada.desenhar?.(ctx, mundo);
  return textosDasChamadas(ctx.chamadas);
}

export const soTextos = (lidos) => lidos.map((lido) => lido.texto);

export const avisosCom = (mundo, texto) => mundo.avisos.filter((aviso) => aviso.texto === texto);

export const centro = (caixa) => ({ x: caixa.x + caixa.largura / 2, y: caixa.y + caixa.altura / 2 });

export const noCentroDoPonto = (ponto, tamanho) => ({ x: ponto.x + (32 - tamanho) / 2, y: ponto.y + (32 - tamanho) / 2 });

export function colocarSobre(jogador, caixa) {
  jogador.x = caixa.x;
  jogador.y = caixa.y;
}
