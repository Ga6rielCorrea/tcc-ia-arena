import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retangulosSeTocam } from '../nucleo/colisao.js';
import { CORES, desenharMundo } from '../nucleo/desenho.js';
import { criarJogo } from '../nucleo/jogo.js';
import { modulosParaCarregar } from '../nucleo/modulos.js';
import { criarMundo } from '../nucleo/mundo.js';
import { criarTeclado } from '../nucleo/teclado.js';
import { MODULOS } from '../modulos/lista.js';
import { criarPainelTempo, instalar } from '../modulos/painel-tempo.js';
import { criarCtxFalso, textosDesenhados } from './apoio/ctx-falso.js';

const VERMELHO = '#ff5c5c';
const FAIXA = { x: 0, y: 452, largura: 640, altura: 28 };

// Repassa as chamadas do ctx falso guardando as propriedades vigentes em cada desenho.
function desenhos(ctx, metodo) {
  const estado = {};
  const lista = [];
  ctx.chamadas.forEach((c, indice) => {
    if (c.propriedade) estado[c.propriedade] = c.valor;
    else if (c.metodo === metodo) lista.push({ indice, args: c.args, ...estado });
  });
  return lista;
}

function textos(ctx) {
  return desenhos(ctx, 'fillText').map((d) => ({ ...d, conteudo: d.args[0], x: d.args[1], y: d.args[2] }));
}

function textoQueComeca(ctx, inicio) {
  return textos(ctx).find((t) => String(t.conteudo).startsWith(inicio));
}

function molduras(ctx) {
  return desenhos(ctx, 'strokeRect').map((d) => {
    const [x, y, largura, altura] = d.args;
    const meio = d.lineWidth / 2;
    return { cor: d.strokeStyle, x0: x - meio, y0: y - meio, x1: x + largura + meio, y1: y + altura + meio };
  });
}

function desenhar(camada, mundo) {
  const ctx = criarCtxFalso();
  camada.desenhar(ctx, mundo);
  return ctx;
}

function mudancas(ctx) {
  return textosDesenhados(ctx).filter((t) => /^[+-]\d+$/.test(t));
}

const item = () => ({ coletavel: true, x: 0, y: 0, largura: 12, altura: 12 });

function mundoComItens(quantidade) {
  return { tempoDeSala: 0, entidades: Array.from({ length: quantidade }, item) };
}

test('desenha a faixa CORES.painel de 640 × 28 px em (0, 452) antes dos textos', () => {
  const ctx = desenhar(criarPainelTempo(), criarMundo());
  const [faixa] = desenhos(ctx, 'fillRect');
  assert.deepEqual(faixa.args, [0, 452, 640, 28]);
  assert.equal(faixa.fillStyle, CORES.painel);
  assert.ok(textos(ctx).every((t) => t.indice > faixa.indice));
});

test('escreve o tempo em MM:SS, com os segundos arredondados para baixo', () => {
  const casos = [[0, 'Tempo: 00:00'], [0.99, 'Tempo: 00:00'], [5.5, 'Tempo: 00:05'], [59.99, 'Tempo: 00:59'], [60, 'Tempo: 01:00'],
    [65.6, 'Tempo: 01:05'], [754.1, 'Tempo: 12:34'], [3599.1, 'Tempo: 59:59']];
  for (const [tempoDeSala, esperado] of casos) {
    const ctx = desenhar(criarPainelTempo(), { tempoDeSala, entidades: [] });
    assert.equal(textoQueComeca(ctx, 'Tempo:')?.conteudo, esperado, `tempoDeSala = ${tempoDeSala}`);
  }
});

test('o tempo fica no canto inferior esquerdo, à esquerda, tamanho 16, cor do texto', () => {
  const tempo = textoQueComeca(desenhar(criarPainelTempo(), { tempoDeSala: 12.3, entidades: [] }), 'Tempo:');
  assert.equal(tempo.x, 8);
  assert.equal(tempo.y, 458);
  assert.equal(tempo.textAlign, 'left');
  assert.equal(tempo.font, '16px monospace');
  assert.equal(tempo.fillStyle, CORES.texto);
});

test('conta só as entidades com coletavel: true e escreve no canto inferior direito', () => {
  const mundo = { tempoDeSala: 0, entidades: [item(), { etiqueta: 'placa' }, item(), { coletavel: false }, { coletavel: 'sim' }] };
  const itens = textoQueComeca(desenhar(criarPainelTempo(), mundo), 'Itens:');
  assert.equal(itens.conteudo, 'Itens: 2');
  assert.equal(itens.x, 632);
  assert.equal(itens.y, 458);
  assert.equal(itens.textAlign, 'right');
  assert.equal(itens.font, '16px monospace');
  assert.equal(itens.fillStyle, CORES.texto);
  assert.equal(textoQueComeca(desenhar(criarPainelTempo(), criarMundo()), 'Itens:').conteudo, 'Itens: 0');
});

test('a primeira atualização só guarda o valor dos itens, sem mostrar diferença', () => {
  const camada = criarPainelTempo();
  const mundo = mundoComItens(3);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), []);
  camada.atualizar(1 / 60, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), []);
  camada.atualizar(1 / 60, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), []);
});

test('quando os itens mudam, escreve a diferença com sinal acima dos itens, em destaque', () => {
  const camada = criarPainelTempo();
  const mundo = mundoComItens(3);
  camada.atualizar(1 / 60, mundo);
  mundo.entidades.pop();
  camada.atualizar(1 / 60, mundo);
  const ctx = desenhar(camada, mundo);
  assert.deepEqual(mudancas(ctx), ['-1']);
  const mudanca = textoQueComeca(ctx, '-1');
  assert.equal(mudanca.x, 600);
  assert.equal(mudanca.y, 432);
  assert.equal(mudanca.textAlign, 'right');
  assert.equal(mudanca.font, '14px monospace');
  assert.equal(mudanca.fillStyle, CORES.destaque);
  assert.equal(textoQueComeca(ctx, 'Itens:').conteudo, 'Itens: 2');

  mundo.entidades.push(item(), item());
  camada.atualizar(1 / 60, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), ['+2']);
});

test('a diferença fica 1 s na tela, contado pelo dt das atualizações', () => {
  const camada = criarPainelTempo();
  const mundo = mundoComItens(2);
  camada.atualizar(0.1, mundo);
  mundo.entidades.pop();
  camada.atualizar(0.1, mundo);
  camada.atualizar(0.5, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), ['-1']);
  camada.atualizar(0.49, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), ['-1']);
  camada.atualizar(0.02, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), []);
});

test('em passos iguais, a diferença dura exatamente 1 s, apesar do arredondamento das somas', () => {
  for (const quadrosPorSegundo of [60, 30, 20, 10, 5, 4]) {
    const passo = 1 / quadrosPorSegundo;
    const camada = criarPainelTempo();
    const mundo = mundoComItens(2);
    camada.atualizar(passo, mundo);
    mundo.entidades.pop();
    camada.atualizar(passo, mundo);
    for (let i = 1; i < quadrosPorSegundo; i += 1) {
      camada.atualizar(passo, mundo);
      assert.deepEqual(mudancas(desenhar(camada, mundo)), ['-1'], `passo 1/${quadrosPorSegundo}, ${i} passos depois`);
    }
    camada.atualizar(passo, mundo);
    assert.deepEqual(mudancas(desenhar(camada, mundo)), [], `passo 1/${quadrosPorSegundo}, 1 s depois`);
  }
});

test('uma mudança nova dentro do 1 s troca o número e recomeça o 1 s', () => {
  const camada = criarPainelTempo();
  const mundo = mundoComItens(4);
  camada.atualizar(0.1, mundo);
  mundo.entidades.pop();
  camada.atualizar(0.1, mundo);
  camada.atualizar(0.6, mundo);
  mundo.entidades.pop();
  mundo.entidades.pop();
  camada.atualizar(0.1, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), ['-2']);
  camada.atualizar(0.9, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), ['-2']);
  camada.atualizar(0.11, mundo);
  assert.deepEqual(mudancas(desenhar(camada, mundo)), []);
});

test('a partir de 60 s o tempo fica vermelho e pisca a cada 0,25 s', () => {
  const visiveis = [60, 60.1, 60.5, 60.74, 61, 125, 3600.2];
  const escondidos = [60.25, 60.3, 60.75, 60.99, 61.25, 125.4];
  for (const tempoDeSala of visiveis) {
    const tempo = textoQueComeca(desenhar(criarPainelTempo(), { tempoDeSala, entidades: [] }), 'Tempo:');
    assert.equal(tempo?.fillStyle, VERMELHO, `tempoDeSala = ${tempoDeSala}`);
  }
  for (const tempoDeSala of escondidos) {
    const ctx = desenhar(criarPainelTempo(), { tempoDeSala, entidades: [] });
    assert.equal(textoQueComeca(ctx, 'Tempo:'), undefined, `tempoDeSala = ${tempoDeSala}`);
    assert.deepEqual(textosDesenhados(ctx), ['Itens: 0'], 'o resto do painel continua');
  }
});

test('antes de 60 s o tempo não pisca e usa CORES.texto', () => {
  for (const tempoDeSala of [0, 0.25, 0.3, 10.3, 59.3, 59.99]) {
    const tempo = textoQueComeca(desenhar(criarPainelTempo(), { tempoDeSala, entidades: [] }), 'Tempo:');
    assert.equal(tempo?.fillStyle, CORES.texto, `tempoDeSala = ${tempoDeSala}`);
  }
});

test('funciona sozinha num mundo de verdade, sem instalar: pegar um item mostra -1', () => {
  const m = criarMundo();
  const t = criarTeclado();
  m.camadasHud.push(criarPainelTempo());
  const coracao = m.adicionarEntidade({
    coletavel: true, x: 300, y: 300, largura: 12, altura: 12,
    atualizar(dt, mundo) {
      if (retangulosSeTocam(coracao, mundo.jogador)) mundo.removerEntidade(coracao);
    },
  });
  m.adicionarEntidade(item());
  m.atualizar(1 / 60, t);
  let ctx = criarCtxFalso();
  desenharMundo(ctx, m);
  assert.deepEqual(textosDesenhados(ctx), ['Tempo: 00:00', 'Itens: 2']);

  coracao.x = m.jogador.x;
  coracao.y = m.jogador.y;
  m.atualizar(1 / 60, t);
  ctx = criarCtxFalso();
  desenharMundo(ctx, m);
  assert.deepEqual(textosDesenhados(ctx), ['Tempo: 00:00', 'Itens: 1', '-1']);
});

test('o tempo segue mundo.tempoDeSala somado quadro a quadro, sem perder segundos pelo arredondamento', () => {
  const m = criarMundo();
  const t = criarTeclado();
  const camada = criarPainelTempo();
  m.camadasHud.push(camada);
  let quadros = 0;
  const avancarAte = (total) => {
    for (; quadros < total; quadros += 1) m.atualizar(1 / 60, t);
    return textoQueComeca(desenhar(camada, m), 'Tempo:');
  };
  assert.equal(avancarAte(60).conteudo, 'Tempo: 00:01');
  assert.equal(avancarAte(59 * 60).conteudo, 'Tempo: 00:59');
  const tempo = avancarAte(3936); // 65,6 s, longe da virada de uma piscada
  assert.equal(tempo?.conteudo, 'Tempo: 01:05');
  assert.equal(tempo?.fillStyle, VERMELHO);
});

test('instalar põe uma camada nova em cada partida nova, e a partida nova começa do zero', () => {
  const jogo = criarJogo();
  instalar(jogo);
  jogo.novaPartida();
  const primeiro = jogo.mundo;
  assert.equal(primeiro.camadasHud.length, 1);
  primeiro.adicionarEntidade(item());
  primeiro.adicionarEntidade(item());
  jogo.atualizar(1 / 60);
  primeiro.entidades.pop();
  for (let i = 0; i < 30; i += 1) jogo.atualizar(1 / 60);
  let ctx = criarCtxFalso();
  jogo.desenhar(ctx);
  assert.deepEqual(textosDesenhados(ctx), ['Tempo: 00:00', 'Itens: 1', '-1']);

  jogo.novaPartida();
  const segundo = jogo.mundo;
  assert.notEqual(segundo, primeiro);
  assert.equal(segundo.camadasHud.length, 1);
  assert.notEqual(segundo.camadasHud[0], primeiro.camadasHud[0]);
  segundo.adicionarEntidade(item());
  segundo.adicionarEntidade(item());
  segundo.adicionarEntidade(item());
  jogo.atualizar(1 / 60);
  ctx = criarCtxFalso();
  jogo.desenhar(ctx);
  assert.deepEqual(textosDesenhados(ctx), ['Tempo: 00:00', 'Itens: 3']);
  assert.deepEqual(molduras(ctx), []);
});

test('?modulo=painel-tempo instala o painel junto com os módulos da lista, como no navegador', async () => {
  const jogo = criarJogo();
  const caminhos = modulosParaCarregar(new URLSearchParams('?modulo=painel-tempo'), MODULOS);
  assert.ok(caminhos.includes('./modulos/painel-tempo.js'));
  for (const caminho of caminhos) jogo.instalar(await import(new URL(`../${caminho.slice(2)}`, import.meta.url)));
  jogo.novaPartida();
  for (let i = 0; i < 90; i += 1) jogo.atualizar(1 / 60);
  const ctx = criarCtxFalso();
  jogo.desenhar(ctx);
  const itens = jogo.mundo.entidades.filter((e) => e.coletavel === true).length;
  const desenhados = textosDesenhados(ctx);
  assert.ok(desenhados.includes('Tempo: 00:01'), desenhados.join(' | '));
  assert.ok(desenhados.includes(`Itens: ${itens}`), desenhados.join(' | '));
});

test('C5: pegar um item acende uma moldura na faixa, em volta dos itens, sem mudar a cor do texto deles', () => {
  const camada = criarPainelTempo();
  const mundo = mundoComItens(3);
  camada.atualizar(1 / 60, mundo);
  assert.deepEqual(molduras(desenhar(camada, mundo)), []);

  mundo.entidades.pop();
  camada.atualizar(1 / 60, mundo);
  const ctx = desenhar(camada, mundo);
  const itens = textoQueComeca(ctx, 'Itens:');
  assert.equal(itens.fillStyle, CORES.texto);
  const caixaDoTexto = { x0: itens.x - String(itens.conteudo).length * 8, y0: 458, x1: itens.x, y1: 458 + 16 };
  const lista = molduras(ctx);
  assert.equal(lista.length, 1);
  const [moldura] = lista;
  assert.equal(moldura.cor, CORES.destaque);
  assert.ok(moldura.x0 >= FAIXA.x && moldura.x1 <= FAIXA.x + FAIXA.largura, 'dentro da faixa na horizontal');
  assert.ok(moldura.y0 >= FAIXA.y && moldura.y1 <= FAIXA.y + FAIXA.altura, 'dentro da faixa na vertical');
  assert.ok(moldura.x0 < caixaDoTexto.x0 && moldura.x1 > caixaDoTexto.x1, 'envolve o texto na horizontal');
  assert.ok(moldura.y0 < caixaDoTexto.y0 && moldura.y1 > caixaDoTexto.y1, 'envolve o texto na vertical');
  const espessura = desenhos(ctx, 'strokeRect')[0].lineWidth;
  assert.ok(moldura.x0 + espessura < caixaDoTexto.x0 && moldura.x1 - espessura > caixaDoTexto.x1, 'o traço não encosta no texto');
  assert.ok(moldura.y0 + espessura < caixaDoTexto.y0 && moldura.y1 - espessura > caixaDoTexto.y1, 'o traço não encosta no texto');

  camada.atualizar(1, mundo);
  assert.deepEqual(molduras(desenhar(camada, mundo)), []);
});

const hex = (cor) => [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));

function sobrepor(corComAlfa, fundo) {
  const [r, g, b, alfa] = corComAlfa.match(/[\d.]+/g).map(Number);
  return [r, g, b].map((c, i) => c * alfa + fundo[i] * (1 - alfa));
}

function luminancia(rgb) {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a, b) {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

test('C4: na sala padrão, a faixa fica sobre a última fileira de paredes e a diferença sobre o chão', () => {
  const { sala } = criarMundo();
  const ultimaLinha = sala.linhas - 1;
  assert.equal(ultimaLinha * 32, 448);
  for (let coluna = 0; coluna < sala.colunas; coluna += 1) assert.ok(sala.ehParede(coluna, ultimaLinha), `coluna ${coluna}`);
  for (const coluna of [17, 18]) assert.equal(sala.ehParede(coluna, 13), false, `coluna ${coluna}`);
});

test('C4: os textos têm contraste de pelo menos 4,5:1 com o que está atrás deles', () => {
  const faixaSobreParede = sobrepor(CORES.painel, hex(CORES.parede));
  const faixaSobreChao = sobrepor(CORES.painel, hex(CORES.fundo));
  for (const fundo of [faixaSobreParede, faixaSobreParede.map(Math.round), faixaSobreChao]) {
    for (const cor of [CORES.texto, VERMELHO]) {
      assert.ok(contraste(hex(cor), fundo) >= 4.5, `${cor} sobre rgb(${fundo.join(', ')}): ${contraste(hex(cor), fundo).toFixed(2)}`);
    }
  }
  assert.ok(contraste(hex(CORES.destaque), hex(CORES.fundo)) >= 4.5, 'a diferença, sobre o chão');
  assert.ok(contraste(hex(CORES.destaque), faixaSobreParede) >= 3, 'a moldura do C5, sobre a faixa');
});

test('aceita um mundo qualquer, sem sala nem jogador', () => {
  const camada = criarPainelTempo();
  camada.atualizar(1 / 60, {});
  assert.deepEqual(textosDesenhados(desenhar(camada, {})), ['Tempo: 00:00', 'Itens: 0']);
  assert.deepEqual(textosDesenhados(desenhar(camada, { tempoDeSala: 5.2, entidades: [item()] })), ['Tempo: 00:05', 'Itens: 1']);
});
