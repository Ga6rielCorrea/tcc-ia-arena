import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUADRO, doModulo, doNucleo, passar, textosDasCamadas } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMundo } = await doNucleo('mundo.js');
const { CORES } = await doNucleo('desenho.js');
const { criarPainelTempo, instalar } = await doModulo('painel-tempo');

const ALERTA = '#ff5c5c';

function mundoComPainel() {
  const mundo = criarMundo();
  mundo.camadasHud.push(criarPainelTempo());
  return mundo;
}

function colocarItens(mundo, quantidade) {
  return Array.from({ length: quantidade }, (_, i) => mundo.adicionarEntidade({ x: 64 + 40 * i, y: 224, largura: 12, altura: 12, coletavel: true }));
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

const LEGENDA = 'Tempo à esquerda, itens à direita';

test('R1.1 - aparece "Tempo: 00:00" na partida nova, "Tempo: 01:05" aos 65,6 s e "Tempo: 01:45" aos 105,6 s', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const { mundo } = jogo;
  passar(mundo, 0.5);
  aparece(mundo, { texto: 'Tempo: 00:00' });
  passar(mundo, 65.1);
  aparece(mundo, { texto: 'Tempo: 01:05' });
  passar(mundo, 40);
  aparece(mundo, { texto: 'Tempo: 01:45' });
});

test('R1.2 - o tempo fica em x = 8, y = 458, alinhado à esquerda, com 16 px e em CORES.texto', () => {
  const mundo = mundoComPainel();
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Tempo: 00:00', x: 8, y: 458, alinhamento: 'left', cor: CORES.texto, fonte: '16px' });
});

test('R2.1 - aparece "Itens: 0" e, com 3 coletáveis entre 5 entidades, "Itens: 3"', () => {
  const mundo = mundoComPainel();
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Itens: 0' });
  colocarItens(mundo, 3);
  mundo.adicionarEntidade({ x: 400, y: 224, largura: 16, altura: 16, etiqueta: 'placa' });
  mundo.adicionarEntidade({ x: 448, y: 224, largura: 12, altura: 12, coletavel: false });
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Itens: 3' });
});

test('R2.2 - os itens ficam em x = 632, y = 458, alinhados à direita, com 16 px e em CORES.texto', () => {
  const mundo = mundoComPainel();
  passar(mundo, QUADRO);
  aparece(mundo, { texto: 'Itens: 0', x: 632, y: 458, alinhamento: 'right', cor: CORES.texto, fonte: '16px' });
});

test('R3.1 - a primeira atualização só guarda os itens, e um item a menos mostra "-1" por 1 s', () => {
  const mundo = mundoComPainel();
  const [item] = colocarItens(mundo, 3);
  passar(mundo, QUADRO);
  naoAparece(mundo, { texto: '+3', x: 600, y: 432 });
  mundo.removerEntidade(item);
  passar(mundo, 0.9);
  aparece(mundo, { texto: '-1', x: 600, y: 432, alinhamento: 'right', cor: CORES.destaque, fonte: '14px' });
  passar(mundo, 0.2);
  naoAparece(mundo, { texto: '-1', x: 600, y: 432 });
});

test('R3.2 - uma mudança nova dentro de 1 s troca para "+2" e recomeça o 1 s', () => {
  const mundo = mundoComPainel();
  const [item] = colocarItens(mundo, 3);
  passar(mundo, QUADRO);
  mundo.removerEntidade(item);
  passar(mundo, 0.5);
  aparece(mundo, { texto: '-1', x: 600, y: 432 });
  colocarItens(mundo, 2);
  passar(mundo, 0.1);
  aparece(mundo, { texto: '+2', x: 600, y: 432 });
  naoAparece(mundo, { texto: '-1', x: 600, y: 432 });
  passar(mundo, 0.8);
  aparece(mundo, { texto: '+2', x: 600, y: 432 });
  passar(mundo, 0.2);
  naoAparece(mundo, { texto: '+2', x: 600, y: 432 });
});

test('R4.1 - a partir de 60 s, o texto do tempo pisca em #ff5c5c: aparece aos 60,1 s, some aos 60,4 s e volta aos 60,6 s', () => {
  const mundo = mundoComPainel();
  passar(mundo, 60.1);
  aparece(mundo, { texto: 'Tempo: 01:00', cor: ALERTA });
  passar(mundo, 0.3);
  naoAparece(mundo, { texto: 'Tempo: 01:00' });
  passar(mundo, 0.2);
  aparece(mundo, { texto: 'Tempo: 01:00', cor: ALERTA });
});

test('R4.2 - antes de 60 s, o texto do tempo não pisca e fica em CORES.texto', () => {
  const mundo = mundoComPainel();
  passar(mundo, 59.4);
  aparece(mundo, { texto: 'Tempo: 00:59', cor: CORES.texto });
});

test('A1 - a legenda aparece em x = 320, y = 432, centralizada, com 14 px e em CORES.apagado, nos 3 primeiros segundos da camada, e some de vez quando o jogador sai do lugar', () => {
  const mundo = criarMundo();
  passar(mundo, 10);
  mundo.camadasHud.push(criarPainelTempo());
  passar(mundo, 0.1);
  aparece(mundo, { texto: LEGENDA, x: 320, y: 432, alinhamento: 'center', cor: CORES.apagado, fonte: '14px' });
  passar(mundo, 2.8);
  aparece(mundo, { texto: LEGENDA, x: 320, y: 432 });
  passar(mundo, 0.2);
  naoAparece(mundo, { texto: LEGENDA });
  passar(mundo, 5);
  naoAparece(mundo, { texto: LEGENDA });
  const andando = mundoComPainel();
  passar(andando, 1);
  aparece(andando, { texto: LEGENDA, x: 320, y: 432 });
  andando.jogador.x += 10;
  passar(andando, 0.1);
  naoAparece(andando, { texto: LEGENDA });
  andando.jogador.x -= 10;
  passar(andando, 0.4);
  naoAparece(andando, { texto: LEGENDA });
});

test('A2 - a partir de 60 s de sala a legenda não aparece, nem quando os 60 s chegam no meio dos 3 s', () => {
  const emAlerta = criarMundo();
  passar(emAlerta, 61);
  emAlerta.camadasHud.push(criarPainelTempo());
  passar(emAlerta, 0.1);
  naoAparece(emAlerta, { texto: LEGENDA });
  passar(emAlerta, 1.3);
  naoAparece(emAlerta, { texto: LEGENDA });
  const mundo = criarMundo();
  passar(mundo, 58.5);
  mundo.camadasHud.push(criarPainelTempo());
  passar(mundo, 0.5);
  aparece(mundo, { texto: LEGENDA, x: 320, y: 432 });
  passar(mundo, 1.2);
  naoAparece(mundo, { texto: LEGENDA });
});
