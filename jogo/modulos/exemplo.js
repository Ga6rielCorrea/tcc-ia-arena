import { retangulosSeTocam } from '../nucleo/colisao.js';
import { retangulo } from '../nucleo/desenho.js';

export function criarPlaca(x, y, mensagem) {
  let tocando = false;
  const placa = {
    etiqueta: 'placa',
    x,
    y,
    largura: 16,
    altura: 16,
    atualizar(dt, mundo) {
      const agora = retangulosSeTocam(placa, mundo.jogador);
      if (agora && !tocando) mundo.mostrarAviso(mensagem, 2);
      tocando = agora;
    },
    desenhar(ctx) {
      retangulo(ctx, placa, '#7fd1ae');
    },
  };
  return placa;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push((j) => {
    j.mundo.adicionarEntidade(criarPlaca(104, 72, 'Bem-vindo à arena!'));
  });
}
