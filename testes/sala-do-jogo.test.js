import { test } from 'node:test';
import assert from 'node:assert/strict';
import { retangulosSeTocam } from '../nucleo/colisao.js';
import { criarSala, SALA_DO_JOGO, TAMANHO_BLOCO } from '../nucleo/sala.js';

const PORTA_VERMELHA = { coluna: 14, linha: 4 };
const PORTA_AZUL = { coluna: 14, linha: 10 };
const COFRE_VERMELHO = [{ coluna: 13, linha: 3 }, { coluna: 14, linha: 3 }];
const COFRE_AZUL = [{ coluna: 13, linha: 11 }, { coluna: 14, linha: 11 }];
const ROTAS_DOS_PATRULHEIROS = [
  [{ x: 100, y: 196 }, { x: 516, y: 196 }],
  [{ x: 324, y: 292 }, { x: 324, y: 420 }, { x: 548, y: 420 }, { x: 548, y: 292 }],
];

const celulaDe = (x, y) => ({ coluna: Math.floor(x / TAMANHO_BLOCO), linha: Math.floor(y / TAMANHO_BLOCO) });
const nome = (c) => `${c.coluna},${c.linha}`;

function alcancaveis(sala, fechadas) {
  const bloqueadas = new Set(fechadas.map(nome));
  const inicio = sala.pontos('J')[0];
  const vistos = new Set([nome(inicio)]);
  const fila = [{ coluna: inicio.coluna, linha: inicio.linha }];
  while (fila.length > 0) {
    const atual = fila.shift();
    for (const [dc, dl] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const vizinha = { coluna: atual.coluna + dc, linha: atual.linha + dl };
      const fora = vizinha.coluna < 0 || vizinha.linha < 0 || vizinha.coluna >= sala.colunas || vizinha.linha >= sala.linhas;
      if (fora || vistos.has(nome(vizinha)) || bloqueadas.has(nome(vizinha)) || sala.ehParede(vizinha.coluna, vizinha.linha)) continue;
      vistos.add(nome(vizinha));
      fila.push(vizinha);
    }
  }
  return (celula) => vistos.has(nome(celula));
}

test('a sala do jogo tem 20 × 15 blocos, a borda toda de parede e o início do jogador no canto', () => {
  assert.equal(SALA_DO_JOGO.length, 15);
  for (const linha of SALA_DO_JOGO) assert.equal(linha.length, 20);
  const sala = criarSala(SALA_DO_JOGO);
  for (let c = 0; c < 20; c += 1) assert.ok(sala.ehParede(c, 0) && sala.ehParede(c, 14));
  for (let l = 0; l < 15; l += 1) assert.ok(sala.ehParede(0, l) && sala.ehParede(19, l));
  assert.deepEqual(sala.pontos('J'), [{ x: 32, y: 32, coluna: 1, linha: 1 }]);
  assert.equal(sala.pontos('i').length, 8);
});

test('com as duas portas fechadas, nenhum bloco dos cofres é alcançável', () => {
  const chega = alcancaveis(criarSala(SALA_DO_JOGO), [PORTA_VERMELHA, PORTA_AZUL]);
  for (const celula of [...COFRE_VERMELHO, ...COFRE_AZUL]) assert.equal(chega(celula), false, nome(celula));
});

test('cada porta, aberta sozinha, dá acesso só ao seu cofre', () => {
  const sala = criarSala(SALA_DO_JOGO);
  const soVermelha = alcancaveis(sala, [PORTA_AZUL]);
  assert.ok(COFRE_VERMELHO.every(soVermelha));
  assert.ok(COFRE_AZUL.every((c) => !soVermelha(c)));
  const soAzul = alcancaveis(sala, [PORTA_VERMELHA]);
  assert.ok(COFRE_AZUL.every(soAzul));
  assert.ok(COFRE_VERMELHO.every((c) => !soAzul(c)));
});

test('com as portas fechadas, os pontos de item, as duas chaves e a placa continuam alcançáveis', () => {
  const sala = criarSala(SALA_DO_JOGO);
  const chega = alcancaveis(sala, [PORTA_VERMELHA, PORTA_AZUL]);
  for (const ponto of sala.pontos('i')) assert.ok(chega(ponto), `item ${nome(ponto)}`);
  for (const [x, y] of [[552, 72], [72, 360], [104, 72]]) assert.ok(chega(celulaDe(x, y)), `${x},${y}`);
});

test('as rotas dos patrulheiros não passam por parede da sala do jogo', () => {
  const sala = criarSala(SALA_DO_JOGO);
  for (const rota of ROTAS_DOS_PATRULHEIROS) {
    rota.forEach((a, i) => {
      const b = rota[(i + 1) % rota.length];
      const trecho = { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), largura: Math.abs(a.x - b.x) + 24, altura: Math.abs(a.y - b.y) + 24 };
      for (const parede of sala.paredes) assert.equal(retangulosSeTocam(trecho, parede), false, `${JSON.stringify(a)} -> ${JSON.stringify(b)}`);
    });
  }
});
