import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ_DO_REPOSITORIO = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function pastaDeProjetoClaude(caminhoAbsoluto) {
  return caminhoAbsoluto.replace(/[^a-zA-Z0-9]/g, '-');
}

export function caminhos(raiz = process.env.TCC_RAIZ ?? RAIZ_DO_REPOSITORIO) {
  const dados = join(raiz, 'dados');
  const avaliacao = process.env.TCC_AVALIACAO ?? resolve(raiz, '..', 'tcc-ia-jogos-avaliacao');
  return {
    raiz,
    jogo: join(raiz, 'jogo'),
    modulos: join(raiz, 'jogo', 'modulos'),
    especificacoes: join(raiz, 'docs', 'especificacoes'),
    dados,
    estado: join(dados, '.tarefa-atual.json'),
    diario: join(dados, 'diario.csv'),
    avaliacoes: join(dados, 'avaliacoes.csv'),
    eventosIa: join(dados, 'eventos-ia.csv'),
    resumoIa: join(dados, 'ia-resumo.csv'),
    metricas: join(dados, 'metricas.csv'),
    interacao: join(dados, 'interacao.csv'),
    estimativas: join(dados, 'estimativas.csv'),
    sorteio: join(dados, 'sorteio.csv'),
    sorteioSemente: join(dados, 'sorteio-semente.txt'),
    ambiente: join(dados, 'ambiente.json'),
    errosGanchos: join(dados, 'ganchos-erros.log'),
    prompts: join(dados, 'prompts'),
    transcricoes: join(dados, 'transcricoes'),
    avaliacao,
    bateria: join(avaliacao, 'bateria'),
    alteracoes: join(avaliacao, 'alteracoes'),
    referencia: join(avaliacao, 'referencia'),
    backup: process.env.TCC_BACKUP ?? resolve(raiz, '..', 'tcc-ia-jogos-backup'),
    transcricoesClaude: process.env.TCC_TRANSCRICOES_CLAUDE ?? join(homedir(), '.claude', 'projects', pastaDeProjetoClaude(raiz)),
  };
}
