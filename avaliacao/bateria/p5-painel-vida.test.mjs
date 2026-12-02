import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUADRO, doModulo, doNucleo, passar, textosDasCamadas } from './apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMundo } = await doNucleo('mundo.js');
const { CORES } = await doNucleo('desenho.js');
const { criarPainelVida, instalar } = await doModulo('painel-vida');

const ALERTA = '#ff5c5c';

function mundoComPainel() {
  const mundo = criarMundo();
  mundo.camadasHud.push(criarPainelVida());
  return mundo;
}

const COMPARACOES = {
  cor: (desenhado, esperado) => String(desenhado).toLowerCase() === String(esperado).toLowerCase(),
  fonte: (desenhado, esperado) => String(desenhado).includes(esperado),
};
const igual = (desenhado, esperado) => desenhado === esperado;
const combina = (lido, esperado) => Object.entries(esperado).every(([chave, valor]) => (COMPARACOES[chave] ?? igual)(lido[chave], valor));

function aparece(mundo, esperado) {
  const lidos = textosDasCamadas(mundo);
  assert.ok(lidos.some((lido) => combina(lido, esperado)), `faltou ${JSON.stringify(esperado)}; desenhados: ${JSON.stringify(lidos)}`);
}

function naoAparece(mundo, esperado) {
  const lidos = textosDasCamadas(mundo);
  assert.ok(!lidos.some((lido) => combina(lido, esperado)), `não devia aparecer ${JSON.stringify(esperado)}; desenhados: ${JSON.stringify(lidos)}`);
}

test('R1.1 - aparece "Vida: 3/3" na partida nova, e o texto acompanha a vida e a vida máxima', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const { mundo } = jogo;
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Vida: 3/3' });
  mundo.jogador.vida = 2;
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Vida: 2/3' });
  mundo.jogador.vidaMaxima = 5;
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Vida: 2/5' });
});

test('R1.2 - a vida fica em x = 8, y = 8, alinhada à esquerda, com 16 px e em CORES.texto', () => {
  const mundo = mundoComPainel();
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Vida: 3/3', x: 8, y: 8, alinhamento: 'left', cor: CORES.texto, fonte: '16px' });
});

test('R2.1 - aparece "Pontos: 0" e, depois de ganhar 120 pontos, "Pontos: 120"', () => {
  const mundo = mundoComPainel();
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Pontos: 0' });
  mundo.jogador.ganharPontos(mundo, 120);
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Pontos: 120' });
});

test('R2.2 - os pontos ficam em x = 632, y = 8, alinhados à direita, com 16 px e em CORES.texto', () => {
  const mundo = mundoComPainel();
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Pontos: 0', x: 632, y: 8, alinhamento: 'right', cor: CORES.texto, fonte: '16px' });
});

test('R3.1 - a primeira atualização só guarda os pontos, e um ganho de 10 mostra "+10" por 1 s', () => {
  const mundo = mundoComPainel();
  mundo.jogador.ganharPontos(mundo, 30);
  passar(mundo, QUADRO);
  naoAparece(mundo, { texto: '+30', x: 600, y: 34 });
  mundo.jogador.ganharPontos(mundo, 10);
  passar(mundo, 0.9);
  aparece(mundo, { texto: '+10', x: 600, y: 34, alinhamento: 'right', cor: CORES.destaque, fonte: '14px' });
  passar(mundo, 0.2);
  naoAparece(mundo, { texto: '+10', x: 600, y: 34 });
});

test('R3.2 - um ganho novo dentro de 1 s troca para "+50" e recomeça o 1 s', () => {
  const mundo = mundoComPainel();
  passar(mundo, QUADRO);
  mundo.jogador.ganharPontos(mundo, 10);
  passar(mundo, 0.5);
  aparece(mundo, { texto: '+10', x: 600, y: 34 });
  mundo.jogador.ganharPontos(mundo, 50);
  passar(mundo, 0.1);
  aparece(mundo, { texto: '+50', x: 600, y: 34 });
  naoAparece(mundo, { texto: '+10', x: 600, y: 34 });
  passar(mundo, 0.8);
  aparece(mundo, { texto: '+50', x: 600, y: 34 });
  passar(mundo, 0.2);
  naoAparece(mundo, { texto: '+50', x: 600, y: 34 });
});

test('R4.1 - com a vida em 1, o texto da vida pisca em #ff5c5c: aparece aos 0,1 s, some aos 0,4 s e volta aos 0,6 s', () => {
  const mundo = mundoComPainel();
  mundo.jogador.vida = 1;
  passar(mundo, 0.1);
  aparece(mundo, { texto: 'Vida: 1/3', cor: ALERTA });
  passar(mundo, 0.3);
  naoAparece(mundo, { texto: 'Vida: 1/3' });
  passar(mundo, 0.2);
  aparece(mundo, { texto: 'Vida: 1/3', cor: ALERTA });
});

test('R4.2 - com a vida em 2, o texto da vida não pisca e fica em CORES.texto', () => {
  const mundo = mundoComPainel();
  mundo.jogador.vida = 2;
  passar(mundo, 0.4);
  aparece(mundo, { texto: 'Vida: 2/3', cor: CORES.texto });
});
