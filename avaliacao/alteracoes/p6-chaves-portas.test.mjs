import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosCom, colocarSobre, doModulo, doNucleo, passar, segurando } from '../bateria/apoio.mjs';

const { criarJogo } = await doNucleo('jogo.js');
const { criarMundo } = await doNucleo('mundo.js');
const { criarChave, criarPorta, instalar } = await doModulo('chaves-portas');

function mundoCom(...entidades) {
  const mundo = criarMundo();
  for (const entidade of entidades) mundo.adicionarEntidade(entidade);
  passar(mundo, 3 / 60);
  return mundo;
}

function partidaNova(jogo) {
  jogo.novaPartida();
  passar(jogo.mundo, 3 / 60);
  return jogo.mundo;
}

function irPara(mundo, x, y) {
  mundo.jogador.x = x;
  mundo.jogador.y = y;
}

function pegar(mundo, chave) {
  colocarSobre(mundo.jogador, chave);
  passar(mundo, 3 / 60);
}

function encostar(mundo, porta) {
  irPara(mundo, porta.x - mundo.jogador.largura - 1, porta.y + 4);
}

function afastar(mundo) {
  irPara(mundo, 36, 36);
  passar(mundo, 3 / 60);
}

const daEtiqueta = (mundo, etiqueta) => mundo.entidades.filter((e) => e.etiqueta === etiqueta);
const descrever = (e) => `${e.cor} em ${e.x},${e.y} com ${e.largura}x${e.altura}`;

test('R1.1 - encostar na chave tira essa chave de mundo.entidades', () => {
  const vermelha = criarChave(72, 200, 'vermelha');
  const azul = criarChave(72, 360, 'azul');
  const mundo = mundoCom(vermelha, azul);
  pegar(mundo, vermelha);
  assert.ok(!mundo.entidades.includes(vermelha));
  assert.ok(mundo.entidades.includes(azul));
});

test('R1.2 - perto da chave sem tocar nela (2 px ao lado, 1 px acima), o jogador não a pega', () => {
  const chave = criarChave(72, 200, 'vermelha');
  const mundo = mundoCom(chave);
  irPara(mundo, chave.x - mundo.jogador.largura - 2, chave.y);
  passar(mundo, 0.5);
  assert.ok(mundo.entidades.includes(chave), 'a 2 px ao lado');
  irPara(mundo, chave.x, chave.y - mundo.jogador.altura - 1);
  passar(mundo, 0.5);
  assert.ok(mundo.entidades.includes(chave), 'a 1 px acima');
});

test('R2.1 - com a chave azul, encostar na porta azul tira a porta do mundo em até 3 quadros', () => {
  const chave = criarChave(72, 200, 'azul');
  const porta = criarPorta(320, 288, 'azul');
  const mundo = mundoCom(chave, porta);
  pegar(mundo, chave);
  assert.ok(mundo.entidades.includes(porta), 'a porta abriu sem o jogador encostar');
  encostar(mundo, porta);
  passar(mundo, 3 / 60);
  assert.ok(!mundo.entidades.includes(porta));
});

test('R2.2 - a chave vermelha não abre a porta azul e abre uma porta vermelha só', () => {
  const chave = criarChave(72, 200, 'vermelha');
  const azul = criarPorta(160, 288, 'azul');
  const primeira = criarPorta(320, 288, 'vermelha');
  const segunda = criarPorta(480, 288, 'vermelha');
  const mundo = mundoCom(chave, azul, primeira, segunda);
  pegar(mundo, chave);
  encostar(mundo, azul);
  passar(mundo, 0.5);
  assert.ok(mundo.entidades.includes(azul), 'a porta azul abriu com a chave vermelha');
  afastar(mundo);
  encostar(mundo, primeira);
  passar(mundo, 3 / 60);
  assert.ok(!mundo.entidades.includes(primeira), 'a primeira porta vermelha não abriu');
  afastar(mundo);
  encostar(mundo, segunda);
  passar(mundo, 0.5);
  assert.ok(mundo.entidades.includes(segunda), 'a mesma chave abriu duas portas');
});

test('R3.1 - sem a chave, segurando a tecla contra a porta por 0,5 s o jogador não passa e aparece "Precisa da chave vermelha"', () => {
  const porta = criarPorta(320, 288, 'vermelha');
  const mundo = mundoCom(porta);
  irPara(mundo, 280, 292);
  passar(mundo, 0.5, segurando('ArrowRight'));
  const borda = mundo.jogador.x + mundo.jogador.largura;
  assert.ok(Math.abs(borda - porta.x) <= 0.5, `borda direita do jogador em ${borda}`);
  assert.ok(mundo.entidades.includes(porta));
  assert.equal(porta.solida, true);
  assert.equal(avisosCom(mundo, 'Precisa da chave vermelha').length, 1);
});

test('R3.2 - o aviso "Precisa da chave azul" dura 1,5 s, não se repete com o jogador encostado e volta numa nova encostada', () => {
  const porta = criarPorta(320, 288, 'azul');
  const mundo = mundoCom(porta);
  encostar(mundo, porta);
  passar(mundo, 1.4);
  assert.equal(avisosCom(mundo, 'Precisa da chave azul').length, 1);
  passar(mundo, 0.2);
  assert.equal(avisosCom(mundo, 'Precisa da chave azul').length, 0);
  afastar(mundo);
  encostar(mundo, porta);
  passar(mundo, 3 / 60);
  assert.equal(avisosCom(mundo, 'Precisa da chave azul').length, 1);
});

test('R4.1 - a partida nova tem chave e porta vermelhas em (552, 72) e (448, 128), e azuis em (72, 360) e (448, 320)', () => {
  const jogo = criarJogo();
  instalar(jogo);
  const mundo = partidaNova(jogo);
  const chaves = daEtiqueta(mundo, 'chave');
  const portas = daEtiqueta(mundo, 'porta');
  assert.deepEqual(chaves.map(descrever).sort(), ['azul em 72,360 com 16x16', 'vermelha em 552,72 com 16x16']);
  assert.deepEqual(portas.map(descrever).sort(), ['azul em 448,320 com 32x32', 'vermelha em 448,128 com 32x32']);
  assert.ok(chaves.every((c) => c.coletavel === true));
  assert.ok(portas.every((p) => p.solida === true));
});

test('R4.2 - a partida nova começa sem chaves: as chaves pegas na anterior voltam e as portas não abrem', () => {
  const jogo = criarJogo();
  instalar(jogo);
  const primeiro = partidaNova(jogo);
  for (const chave of daEtiqueta(primeiro, 'chave')) pegar(primeiro, chave);
  const mundo = partidaNova(jogo);
  assert.deepEqual(daEtiqueta(mundo, 'chave').map((c) => c.cor).sort(), ['azul', 'vermelha']);
  for (const porta of daEtiqueta(mundo, 'porta')) {
    encostar(mundo, porta);
    passar(mundo, 0.5);
    assert.ok(mundo.entidades.includes(porta), `a porta ${porta.cor} abriu`);
    afastar(mundo);
  }
});

test('A1 - com uma chave guardada, encostar em outra chave não a pega: ela fica no lugar e aparece "Você já tem uma chave"', () => {
  const vermelha = criarChave(72, 200, 'vermelha');
  const azul = criarChave(72, 360, 'azul');
  const mundo = mundoCom(vermelha, azul);
  pegar(mundo, vermelha);
  pegar(mundo, azul);
  assert.ok(mundo.entidades.includes(azul), 'a segunda chave foi pega');
  assert.deepEqual([azul.x, azul.y], [72, 360]);
  assert.equal(avisosCom(mundo, 'Você já tem uma chave').length, 1);
});

test('A2 - o aviso "Você já tem uma chave" sai uma vez por encostada, e depois de gastar a chave numa porta o jogador pega a outra', () => {
  const vermelha = criarChave(72, 200, 'vermelha');
  const azul = criarChave(72, 360, 'azul');
  const porta = criarPorta(320, 288, 'vermelha');
  const mundo = mundoCom(vermelha, azul, porta);
  pegar(mundo, vermelha);
  colocarSobre(mundo.jogador, azul);
  passar(mundo, 1.4);
  assert.equal(avisosCom(mundo, 'Você já tem uma chave').length, 1, 'aos 1,4 s');
  passar(mundo, 0.2);
  assert.equal(avisosCom(mundo, 'Você já tem uma chave').length, 0, 'aos 1,6 s, ainda encostado');
  afastar(mundo);
  pegar(mundo, azul);
  assert.equal(avisosCom(mundo, 'Você já tem uma chave').length, 1, 'numa nova encostada');
  afastar(mundo);
  encostar(mundo, porta);
  passar(mundo, 3 / 60);
  assert.ok(!mundo.entidades.includes(porta), 'a chave vermelha não abriu a porta vermelha');
  afastar(mundo);
  pegar(mundo, azul);
  assert.ok(!mundo.entidades.includes(azul), 'depois de gastar a chave vermelha, a azul não foi pega');
});
