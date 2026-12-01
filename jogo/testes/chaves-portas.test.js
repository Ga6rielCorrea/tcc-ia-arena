import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CORES } from '../nucleo/desenho.js';
import { criarJogo } from '../nucleo/jogo.js';
import { criarMundo } from '../nucleo/mundo.js';
import { criarTeclado } from '../nucleo/teclado.js';
import { chavesDoJogador, criarChave, criarPorta, instalar } from '../modulos/chaves-portas.js';
import { criarCtxFalso, textosDesenhados } from './apoio/ctx-falso.js';

const CORREDOR = [
  '##########',
  '#J.......#',
  '##########',
];

const SALA_ABERTA = [
  '#######',
  '#.....#',
  '#.....#',
  '#..J..#',
  '#.....#',
  '#.....#',
  '#######',
];

const VISUAL = {
  vermelha: { cor: '#ff6464', letra: 'V' },
  azul: { cor: '#5aa0ff', letra: 'A' },
};

function quadros(mundo, teclado, quantidade) {
  for (let i = 0; i < quantidade; i += 1) mundo.atualizar(1 / 60, teclado);
}

function andarParaDireita(mundo, quantidade) {
  const teclado = criarTeclado();
  teclado.pressionar('ArrowRight');
  quadros(mundo, teclado, quantidade);
  return teclado;
}

function avisosDaPorta(mundo, cor) {
  return mundo.avisos.filter((aviso) => aviso.texto === `Precisa da chave ${cor}`).length;
}

function desenhar(entidade) {
  const ctx = criarCtxFalso();
  entidade.desenhar(ctx, criarMundo());
  return ctx;
}

function desenharPainel(mundo) {
  const ctx = criarCtxFalso();
  for (const camada of mundo.camadasHud) camada.desenhar?.(ctx, mundo);
  return ctx;
}

function explicacoesNaTela(mundo) {
  return textosDesenhados(desenharPainel(mundo)).filter((t) => /^(Chave|Porta):/.test(t));
}

function estilos(ctx, propriedade) {
  return ctx.chamadas.filter((c) => c.propriedade === propriedade).map((c) => c.valor);
}

function estiloAntes(ctx, indice) {
  return ctx.chamadas.slice(0, indice).findLast((c) => c.propriedade === 'fillStyle')?.valor;
}

function corDoRetangulo(ctx, [x, y, largura, altura]) {
  const i = ctx.chamadas.findIndex((c) => c.metodo === 'fillRect' && c.args[0] === x && c.args[1] === y && c.args[2] === largura && c.args[3] === altura);
  assert.ok(i >= 0, `nenhum fillRect(${x}, ${y}, ${largura}, ${altura})`);
  return estiloAntes(ctx, i);
}

function dentro([x, y, largura, altura], px, py) {
  return px >= x && px <= x + largura && py >= y && py <= y + altura;
}

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a, b) {
  const [clara, escura] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (clara + 0.05) / (escura + 0.05);
}

// Para cada texto desenhado, o contraste da cor dele com o último retângulo cheio pintado atrás dele.
function contrastesDosTextos(ctx) {
  return ctx.chamadas.flatMap((chamada, i) => {
    if (chamada.metodo !== 'fillText') return [];
    const [conteudo, x, y] = chamada.args;
    const atras = ctx.chamadas.slice(0, i).findLastIndex((c) => c.metodo === 'fillRect' && dentro(c.args, x, y + 1));
    assert.ok(atras >= 0, `nada pintado atrás de "${conteudo}"`);
    return [{ conteudo, valor: contraste(estiloAntes(ctx, i), estiloAntes(ctx, atras)) }];
  });
}

test('criarChave e criarPorta devolvem as entidades com a interface pedida', () => {
  const chave = criarChave(10, 20, 'vermelha');
  assert.deepEqual(
    [chave.etiqueta, chave.coletavel, chave.cor, chave.x, chave.y, chave.largura, chave.altura],
    ['chave', true, 'vermelha', 10, 20, 16, 16],
  );
  const porta = criarPorta(30, 40, 'azul');
  assert.deepEqual(
    [porta.etiqueta, porta.cor, porta.solida, porta.x, porta.y, porta.largura, porta.altura],
    ['porta', 'azul', true, 30, 40, 32, 32],
  );
  for (const entidade of [chave, porta]) {
    assert.equal(typeof entidade.atualizar, 'function');
    assert.equal(typeof entidade.desenhar, 'function');
  }
});

test('a chave que toca o jogador sai das entidades e fica guardada com ele', () => {
  const m = criarMundo({ mapa: CORREDOR });
  const longe = m.adicionarEntidade(criarChave(200, 40, 'azul'));
  m.adicionarEntidade(criarChave(m.jogador.x + 20, m.jogador.y + 4, 'vermelha'));
  quadros(m, criarTeclado(), 1);
  assert.equal(m.entidades.length, 1);
  assert.equal(m.entidades[0], longe);
  assert.deepEqual(chavesDoJogador(m), ['vermelha']);
});

test('a chave só encostada no jogador, sem as caixas se tocarem, fica no lugar', () => {
  const m = criarMundo({ mapa: CORREDOR });
  const chave = m.adicionarEntidade(criarChave(m.jogador.x + m.jogador.largura, m.jogador.y, 'vermelha'));
  quadros(m, criarTeclado(), 1);
  assert.ok(m.entidades.includes(chave));
  assert.deepEqual(chavesDoJogador(m), []);
});

test('com a chave da cor, encostar na porta abre a porta e gasta a chave', () => {
  const m = criarMundo({ mapa: CORREDOR });
  m.adicionarEntidade(criarChave(m.jogador.x, m.jogador.y, 'vermelha'));
  const porta = m.adicionarEntidade(criarPorta(128, 32, 'vermelha'));
  andarParaDireita(m, 60);
  assert.equal(m.entidades.includes(porta), false);
  assert.equal(m.solidos().includes(porta), false);
  assert.deepEqual(chavesDoJogador(m), []);
  assert.ok(m.jogador.x > 128, 'o jogador passa por onde estava a porta');
  assert.equal(m.avisos.length, 0);
});

test('sem a chave, a porta segura o jogador e avisa só quando ele começa a encostar', () => {
  const m = criarMundo({ mapa: CORREDOR });
  const porta = m.adicionarEntidade(criarPorta(128, 32, 'vermelha'));
  const t = andarParaDireita(m, 60);
  assert.equal(m.jogador.x, 128 - 24);
  assert.ok(m.entidades.includes(porta));
  assert.equal(porta.solida, true);
  assert.equal(avisosDaPorta(m, 'vermelha'), 1);
  quadros(m, t, 60);
  assert.equal(m.avisos.length, 0, 'ficar encostado não repete o aviso, e o primeiro já acabou');
  t.soltar('ArrowRight');
  t.pressionar('ArrowLeft');
  quadros(m, t, 10);
  t.soltar('ArrowLeft');
  t.pressionar('ArrowRight');
  quadros(m, t, 20);
  assert.equal(avisosDaPorta(m, 'vermelha'), 1, 'encostar de novo avisa de novo');
});

test('o aviso da porta trancada é dado com mostrarAviso por 1,5 s', () => {
  const m = criarMundo({ mapa: CORREDOR });
  const pedidos = [];
  const mostrar = m.mostrarAviso;
  m.mostrarAviso = (texto, duracao) => {
    pedidos.push([texto, duracao]);
    mostrar(texto, duracao);
  };
  m.adicionarEntidade(criarPorta(m.jogador.x + m.jogador.largura, 32, 'azul'));
  quadros(m, criarTeclado(), 3);
  assert.deepEqual(pedidos, [['Precisa da chave azul', 1.5]]);
  quadros(m, criarTeclado(), 85);
  assert.equal(m.avisos.length, 1);
  quadros(m, criarTeclado(), 3);
  assert.equal(m.avisos.length, 0);
});

test('o jogador encosta na porta com até 2 px de distância, de qualquer lado', () => {
  const lados = {
    direita: (j, folga) => [j.x + j.largura + folga, j.y],
    esquerda: (j, folga) => [j.x - 32 - folga, j.y],
    abaixo: (j, folga) => [j.x, j.y + j.altura + folga],
    acima: (j, folga) => [j.x, j.y - 32 - folga],
  };
  for (const [lado, posicao] of Object.entries(lados)) {
    for (const [folga, encosta] of [[0, true], [1.5, true], [2.5, false]]) {
      const m = criarMundo({ mapa: SALA_ABERTA });
      m.adicionarEntidade(criarPorta(...posicao(m.jogador, folga), 'vermelha'));
      quadros(m, criarTeclado(), 1);
      assert.equal(avisosDaPorta(m, 'vermelha'), encosta ? 1 : 0, `${lado}, ${folga} px`);
    }
  }
});

test('a chave de outra cor não abre a porta e continua guardada', () => {
  const m = criarMundo({ mapa: CORREDOR });
  m.adicionarEntidade(criarChave(m.jogador.x, m.jogador.y, 'azul'));
  const porta = m.adicionarEntidade(criarPorta(128, 32, 'vermelha'));
  andarParaDireita(m, 60);
  assert.ok(m.entidades.includes(porta));
  assert.deepEqual(chavesDoJogador(m), ['azul']);
  assert.equal(avisosDaPorta(m, 'vermelha'), 1);
});

test('cada chave abre uma porta só', () => {
  const m = criarMundo({ mapa: CORREDOR });
  m.adicionarEntidade(criarChave(m.jogador.x, m.jogador.y, 'vermelha'));
  const primeira = m.adicionarEntidade(criarPorta(128, 32, 'vermelha'));
  const segunda = m.adicionarEntidade(criarPorta(192, 32, 'vermelha'));
  andarParaDireita(m, 90);
  assert.equal(m.entidades.includes(primeira), false);
  assert.ok(m.entidades.includes(segunda));
  assert.equal(m.jogador.x, 192 - 24);
  assert.equal(avisosDaPorta(m, 'vermelha'), 1);
});

test('duas chaves da mesma cor abrem duas portas', () => {
  const m = criarMundo({ mapa: CORREDOR });
  m.adicionarEntidade(criarChave(m.jogador.x, m.jogador.y, 'azul'));
  m.adicionarEntidade(criarChave(m.jogador.x + 4, m.jogador.y, 'azul'));
  m.adicionarEntidade(criarPorta(128, 32, 'azul'));
  m.adicionarEntidade(criarPorta(192, 32, 'azul'));
  andarParaDireita(m, 90);
  assert.equal(m.contarEntidades('porta'), 0);
  assert.deepEqual(chavesDoJogador(m), []);
});

test('instalar coloca as chaves e as portas a cada partida nova', () => {
  const jogo = criarJogo();
  instalar(jogo);
  for (let partida = 0; partida < 2; partida += 1) {
    jogo.novaPartida();
    assert.deepEqual(jogo.mundo.entidades.map((e) => [e.etiqueta, e.cor, e.x, e.y]), [
      ['chave', 'vermelha', 552, 72],
      ['porta', 'vermelha', 448, 128],
      ['chave', 'azul', 72, 360],
      ['porta', 'azul', 448, 320],
    ]);
  }
});

test('as chaves guardadas são da partida: uma partida nova começa sem chaves', () => {
  const jogo = criarJogo();
  instalar(jogo);
  const primeira = jogo.novaPartida();
  Object.assign(primeira.jogador, { x: 548, y: 68 });
  jogo.atualizar(1 / 60);
  assert.deepEqual(chavesDoJogador(primeira), ['vermelha']);
  const segunda = jogo.novaPartida();
  assert.deepEqual(chavesDoJogador(segunda), []);
  Object.assign(segunda.jogador, { x: 448 - 24, y: 132 });
  jogo.atualizar(1 / 60);
  assert.equal(segunda.contarEntidades('porta'), 2);
  assert.equal(avisosDaPorta(segunda, 'vermelha'), 1);
});

test('na sala padrão, a chave vermelha abre a porta vermelha e a azul continua trancada', () => {
  const jogo = criarJogo();
  instalar(jogo);
  const m = jogo.novaPartida();
  Object.assign(m.jogador, { x: 548, y: 68 });
  jogo.atualizar(1 / 60);
  Object.assign(m.jogador, { x: 400, y: 132 });
  jogo.teclado.pressionar('ArrowRight');
  for (let i = 0; i < 30; i += 1) jogo.atualizar(1 / 60);
  assert.deepEqual(m.entidades.filter((e) => e.etiqueta === 'porta').map((p) => p.cor), ['azul']);
  assert.ok(m.jogador.x > 448 - 24, 'o jogador entra onde estava a porta');
  assert.deepEqual(chavesDoJogador(m), []);
});

test('a chave é um quadrado 16 × 16 da cor dela, com a letra da cor', () => {
  for (const [cor, { cor: hex, letra }] of Object.entries(VISUAL)) {
    const ctx = desenhar(criarChave(100, 50, cor));
    assert.equal(corDoRetangulo(ctx, [100, 50, 16, 16]), hex);
    assert.deepEqual(textosDesenhados(ctx), [letra]);
  }
});

test('a porta é um bloco 32 × 32 da cor dela, com uma fechadura escura no meio e a letra da cor', () => {
  for (const [cor, { cor: hex, letra }] of Object.entries(VISUAL)) {
    const ctx = desenhar(criarPorta(64, 96, cor));
    assert.equal(corDoRetangulo(ctx, [64, 96, 32, 32]), hex);
    const fechadura = ctx.chamadas.findIndex((c, i) => c.metodo === 'fillRect' && dentro(c.args, 80, 112) && luminancia(estiloAntes(ctx, i)) < 0.02);
    assert.ok(fechadura >= 0, 'marca escura no meio da porta');
    assert.ok(textosDesenhados(ctx).includes(letra));
  }
});

test('contraste: chaves e portas com 3:1 sobre o fundo; textos com 4,5:1 sobre o que está atrás', () => {
  for (const [cor, { cor: hex }] of Object.entries(VISUAL)) {
    assert.ok(contraste(hex, CORES.fundo) >= 3, cor);
    for (const entidade of [criarChave(0, 0, cor), criarPorta(0, 0, cor)]) {
      for (const { conteudo, valor } of contrastesDosTextos(desenhar(entidade))) assert.ok(valor >= 4.5, `${conteudo}: ${valor}`);
    }
  }
  const m = criarMundo({ mapa: SALA_ABERTA });
  m.adicionarEntidade(criarPorta(150, 150, 'azul'));
  quadros(m, criarTeclado(), 1);
  const vazio = contrastesDosTextos(desenharPainel(m));
  m.adicionarEntidade(criarChave(m.jogador.x, m.jogador.y, 'vermelha'));
  m.adicionarEntidade(criarChave(m.jogador.x, m.jogador.y, 'azul'));
  quadros(m, criarTeclado(), 1);
  const cheio = contrastesDosTextos(desenharPainel(m));
  for (const { conteudo, valor } of [...vazio, ...cheio]) assert.ok(valor >= 4.5, `${conteudo}: ${valor}`);
});

test('o painel mostra quais chaves o jogador tem', () => {
  const m = criarMundo({ mapa: SALA_ABERTA });
  const vermelha = m.adicionarEntidade(criarChave(40, 40, 'vermelha'));
  const azul = m.adicionarEntidade(criarChave(160, 160, 'azul'));
  quadros(m, criarTeclado(), 1);
  let textos = textosDesenhados(desenharPainel(m));
  assert.ok(textos.includes('Chaves:'));
  assert.ok(textos.includes('nenhuma'));
  Object.assign(m.jogador, { x: azul.x, y: azul.y });
  quadros(m, criarTeclado(), 1);
  const ctx = desenharPainel(m);
  textos = textosDesenhados(ctx);
  assert.ok(textos.includes('A') && !textos.includes('V') && !textos.includes('nenhuma'));
  assert.ok(estilos(ctx, 'fillStyle').includes(VISUAL.azul.cor));
  Object.assign(m.jogador, { x: vermelha.x, y: vermelha.y });
  quadros(m, criarTeclado(), 1);
  textos = textosDesenhados(desenharPainel(m));
  assert.ok(textos.includes('A') && textos.includes('V'));
});

test('cada partida tem uma camada só no painel, mesmo com várias chaves e portas', () => {
  const m = criarMundo({ mapa: SALA_ABERTA });
  m.adicionarEntidade(criarChave(40, 40, 'vermelha'));
  m.adicionarEntidade(criarChave(160, 40, 'azul'));
  m.adicionarEntidade(criarPorta(150, 150, 'azul'));
  quadros(m, criarTeclado(), 3);
  assert.equal(m.camadasHud.length, 1);
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  jogo.atualizar(1 / 60);
  assert.equal(jogo.mundo.camadasHud.length, 1);
});

test('na primeira vez que chave e porta aparecem na partida, um texto curto explica como funcionam', () => {
  const m = criarMundo({ mapa: SALA_ABERTA });
  const t = criarTeclado();
  m.adicionarEntidade(criarChave(40, 40, 'vermelha'));
  quadros(m, t, 1);
  assert.equal(explicacoesNaTela(m).length, 1);
  assert.match(explicacoesNaTela(m)[0], /^Chave:/);
  m.adicionarEntidade(criarPorta(150, 40, 'vermelha'));
  quadros(m, t, 1);
  assert.equal(explicacoesNaTela(m).length, 2);
  assert.match(explicacoesNaTela(m)[1], /^Porta:.*mesma cor/);
  assert.equal(m.avisos.length, 0, 'a explicação não ocupa os avisos');
  quadros(m, t, 6 * 60);
  assert.deepEqual(explicacoesNaTela(m), []);
  m.adicionarEntidade(criarChave(40, 150, 'azul'));
  m.adicionarEntidade(criarPorta(150, 150, 'azul'));
  quadros(m, t, 1);
  assert.deepEqual(explicacoesNaTela(m), [], 'só na primeira vez da partida');
  const outra = criarMundo({ mapa: SALA_ABERTA });
  outra.adicionarEntidade(criarPorta(150, 150, 'azul'));
  quadros(outra, t, 1);
  assert.equal(explicacoesNaTela(outra).length, 1, 'uma partida nova explica de novo');
});

test('pegar a chave e abrir a porta têm retorno visual, que some com o tempo da partida', () => {
  const m = criarMundo({ mapa: CORREDOR });
  const chave = m.adicionarEntidade(criarChave(160, 40, 'vermelha'));
  const porta = m.adicionarEntidade(criarPorta(224, 32, 'vermelha'));
  const t = criarTeclado();
  quadros(m, t, 7 * 60);
  assert.deepEqual(estilos(desenharPainel(m), 'strokeStyle'), []);

  Object.assign(m.jogador, { x: chave.x, y: 36 });
  quadros(m, t, 1);
  const tracos = estilos(desenharPainel(m), 'strokeStyle');
  assert.ok(tracos.includes(VISUAL.vermelha.cor), 'contorno onde estava a chave');
  assert.ok(tracos.includes(CORES.destaque), 'destaque na chave nova do painel');
  quadros(m, t, 60);
  assert.deepEqual(estilos(desenharPainel(m), 'strokeStyle'), []);

  Object.assign(m.jogador, { x: porta.x - 24, y: 36 });
  quadros(m, t, 1);
  assert.equal(m.entidades.includes(porta), false);
  const abrindo = desenharPainel(m);
  assert.ok(estilos(abrindo, 'fillStyle').includes(VISUAL.vermelha.cor), 'a porta encolhe no lugar');
  assert.ok(estilos(abrindo, 'strokeStyle').includes(VISUAL.vermelha.cor), 'contorno onde estava a porta');
  quadros(m, t, 60);
  const depois = desenharPainel(m);
  assert.equal(estilos(depois, 'fillStyle').includes(VISUAL.vermelha.cor), false);
  assert.deepEqual(estilos(depois, 'strokeStyle'), []);
});

test('a porta trancada ganha um contorno claro quando o jogador começa a encostar', () => {
  const m = criarMundo({ mapa: CORREDOR });
  const porta = m.adicionarEntidade(criarPorta(m.jogador.x + m.jogador.largura, 32, 'azul'));
  assert.equal(estilos(desenhar(porta), 'strokeStyle').includes(CORES.texto), false);
  quadros(m, criarTeclado(), 1);
  assert.ok(estilos(desenhar(porta), 'strokeStyle').includes(CORES.texto));
  quadros(m, criarTeclado(), 60);
  assert.equal(estilos(desenhar(porta), 'strokeStyle').includes(CORES.texto), false);
});
