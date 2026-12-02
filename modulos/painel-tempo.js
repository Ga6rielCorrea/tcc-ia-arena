import { CORES, contorno, retangulo, texto } from '../nucleo/desenho.js';

const FAIXA = { x: 0, y: 452, largura: 640, altura: 28 };
const TEMPO = { x: 8, y: 458, tamanho: 16 };
const ITENS = { x: 632, y: 458, tamanho: 16 };
const MUDANCA = { x: 600, y: 432, tamanho: 14 };
const COR_DO_ALERTA = '#ff5c5c';
const INICIO_DO_ALERTA = 60;
const MEIA_PISCADA = 0.25;
const DURACAO_DA_MUDANCA = 1;
// Somar dt acumula erro de arredondamento (3540 quadros de 1/60 s dão 58,999… s, não 59 s):
// a folga evita perder um segundo inteiro e mostrar a mudança um passo além de 1 s.
const FOLGA = 1e-9;

function doisDigitos(n) {
  return String(n).padStart(2, '0');
}

function tempoDaSala(mundo) {
  const t = mundo?.tempoDeSala;
  return Number.isFinite(t) && t > 0 ? t : 0;
}

function contarItens(mundo) {
  return (mundo?.entidades ?? []).filter((e) => e.coletavel === true).length;
}

function comSinal(n) {
  return n > 0 ? `+${n}` : String(n);
}

function desenharTempo(ctx, t) {
  const segundos = Math.floor(t + FOLGA);
  const alerta = segundos >= INICIO_DO_ALERTA;
  if (alerta && Math.floor(t / MEIA_PISCADA) % 2 !== 0) return;
  const conteudo = `Tempo: ${doisDigitos(Math.floor(segundos / 60))}:${doisDigitos(segundos % 60)}`;
  texto(ctx, conteudo, TEMPO.x, TEMPO.y, { cor: alerta ? COR_DO_ALERTA : CORES.texto, tamanho: TEMPO.tamanho, alinhamento: 'left' });
}

// Retorno visual na faixa quando os itens mudam (C5): uma moldura em volta do contador,
// sem passar por trás de nenhum texto (o traço fica entre y = 453 e 479, dentro da faixa).
// Chamada logo depois de escrever os itens, para medir o texto com a fonte dele.
function destacarItens(ctx, conteudo) {
  const medida = ctx.measureText?.(conteudo)?.width;
  const largura = Math.ceil(Number.isFinite(medida) ? medida : conteudo.length * ITENS.tamanho * 0.6);
  contorno(ctx, { x: ITENS.x - largura - 4, y: ITENS.y - 2, largura: largura + 8, altura: ITENS.tamanho + 4 }, CORES.destaque, 2);
}

export function criarPainelTempo() {
  let itensAntes = null;
  let mudanca = 0;
  let restante = 0;
  return {
    atualizar(dt, mundo) {
      if (dt > 0) restante = Math.max(0, restante - dt);
      const itens = contarItens(mundo);
      if (itensAntes !== null && itens !== itensAntes) {
        mudanca = itens - itensAntes;
        restante = DURACAO_DA_MUDANCA;
      }
      itensAntes = itens;
    },
    desenhar(ctx, mundo) {
      retangulo(ctx, FAIXA, CORES.painel);
      desenharTempo(ctx, tempoDaSala(mundo));
      const itens = `Itens: ${contarItens(mundo)}`;
      texto(ctx, itens, ITENS.x, ITENS.y, { cor: CORES.texto, tamanho: ITENS.tamanho, alinhamento: 'right' });
      if (restante <= FOLGA) return;
      destacarItens(ctx, itens);
      texto(ctx, comSinal(mudanca), MUDANCA.x, MUDANCA.y, { cor: CORES.destaque, tamanho: MUDANCA.tamanho, alinhamento: 'right' });
    },
  };
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push((j) => {
    j.mundo.camadasHud.push(criarPainelTempo());
  });
}
