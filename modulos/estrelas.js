import { retangulosSeTocam } from '../nucleo/colisao.js';

export const POSICOES_DAS_ESTRELAS = [{ x: 440, y: 104 }, { x: 440, y: 360 }];

const PONTOS_POR_ESTRELA = 100;
const COR_DA_ESTRELA = '#ffe066';
const COR_DO_CONTORNO = '#8a6d00';

function minutosESegundos(segundos) {
  const total = Math.floor(segundos);
  const minutos = String(Math.floor(total / 60)).padStart(2, '0');
  const resto = String(total % 60).padStart(2, '0');
  return `${minutos}:${resto}`;
}

function desenharEstrela(ctx, estrela) {
  const cx = estrela.x + estrela.largura / 2;
  const cy = estrela.y + estrela.altura / 2;
  const externo = estrela.largura / 2;
  const interno = externo * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const raio = i % 2 === 0 ? externo : interno;
    const angulo = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = cx + raio * Math.cos(angulo);
    const py = cy + raio * Math.sin(angulo);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = COR_DA_ESTRELA;
  ctx.fill();
  ctx.strokeStyle = COR_DO_CONTORNO;
  ctx.lineWidth = 1;
  ctx.stroke();
}

export function criarEstrela(x, y) {
  const estrela = {
    etiqueta: 'estrela',
    coletavel: true,
    x,
    y,
    largura: 16,
    altura: 16,
    atualizar(dt, mundo) {
      if (!retangulosSeTocam(estrela, mundo.jogador)) return;
      mundo.removerEntidade(estrela);
      mundo.jogador.ganharPontos(mundo, PONTOS_POR_ESTRELA);
      mundo.eventos.emitir('estrela', { restantes: mundo.contarEntidades('estrela') });
    },
    desenhar(ctx) {
      desenharEstrela(ctx, estrela);
    },
  };
  return estrela;
}

export function instalar(jogo) {
  jogo.aoNovaPartida.push((j) => {
    const { mundo } = j;
    for (const posicao of POSICOES_DAS_ESTRELAS) mundo.adicionarEntidade(criarEstrela(posicao.x, posicao.y));
    mundo.mostrarAviso('Pegue as 2 estrelas atrás das portas', 5);
    mundo.eventos.ouvir('estrela', ({ restantes }) => {
      if (restantes > 0) mundo.mostrarAviso(`Estrela! Falta ${restantes}`, 2);
      else j.encerrarPartida('vitoria');
    });
  });
  jogo.aoFimDePartida.push((j, resultado) => {
    if (resultado !== 'vitoria') return null;
    const { jogador, tempoDeSala } = j.mundo;
    return j.criarTelaTexto({
      titulo: 'Você venceu!',
      linhas: [`Pontos: ${jogador.pontos}`, `Tempo: ${minutosESegundos(tempoDeSala)}`],
      aoVoltar: () => j.voltarAoInicio(),
    });
  });
}
