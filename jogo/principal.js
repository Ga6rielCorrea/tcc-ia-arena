import { criarArmazenamento, criarArmazenamentoEmMemoria } from './nucleo/armazenamento.js';
import { criarJogo } from './nucleo/jogo.js';
import { criarLaco } from './nucleo/laco.js';

const TECLAS_DO_JOGO = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Escape', 'KeyW', 'KeyA', 'KeyS', 'KeyD']);

function armazenamentoDoNavegador() {
  try {
    const local = window.localStorage;
    local.getItem('teste');
    return criarArmazenamento(local);
  } catch {
    return criarArmazenamentoEmMemoria();
  }
}

async function carregarModulos(jogo) {
  const nome = new URLSearchParams(window.location.search).get('modulo');
  if (nome) {
    if (!/^[a-z0-9-]+$/.test(nome)) throw new Error(`nome de módulo inválido: ${nome}`);
    jogo.instalar(await import(`./modulos/${nome}.js`));
    return;
  }
  const { MODULOS } = await import('./modulos/lista.js');
  for (const caminho of MODULOS) jogo.instalar(await import(caminho));
}

async function principal() {
  const canvas = document.getElementById('tela');
  const ctx = canvas.getContext('2d');
  const jogo = criarJogo({ armazenamento: armazenamentoDoNavegador(), semente: Date.now() % 1000000 });
  window.addEventListener('keydown', (evento) => {
    if (TECLAS_DO_JOGO.has(evento.code)) evento.preventDefault();
    jogo.teclado.pressionar(evento.code);
  });
  window.addEventListener('keyup', (evento) => jogo.teclado.soltar(evento.code));
  window.addEventListener('blur', () => jogo.teclado.soltarTodas());
  await carregarModulos(jogo);
  jogo.iniciar();
  canvas.focus();
  const laco = criarLaco({ atualizar: (dt) => jogo.atualizar(dt), desenhar: () => jogo.desenhar(ctx) });
  let antes = performance.now();
  function quadro(agora) {
    laco.avancar(Math.min((agora - antes) / 1000, 0.25));
    antes = agora;
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
}

principal().catch((erro) => {
  document.getElementById('erro').textContent = String(erro?.message ?? erro);
  console.error(erro);
});
