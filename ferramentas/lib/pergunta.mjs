import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline/promises';

export function criarPerguntador(respostasProntas = null) {
  if (respostasProntas) {
    const fila = [...respostasProntas];
    return {
      async perguntar() {
        if (fila.length === 0) throw new Error('faltou resposta pronta para uma pergunta');
        return String(fila.shift()).trim();
      },
      fechar() {},
      restantes: () => fila.length,
    };
  }
  const leitor = createInterface({ input: stdin, output: stdout });
  return {
    async perguntar(texto) {
      return (await leitor.question(texto)).trim();
    },
    fechar() {
      leitor.close();
    },
    restantes: () => 0,
  };
}

export async function perguntarNumero(perguntador, texto, { minimo = 0, inteiro = true, saida = stdout } = {}) {
  for (;;) {
    const bruto = await perguntador.perguntar(texto);
    const valor = Number(bruto.replace(',', '.'));
    if (bruto !== '' && Number.isFinite(valor) && valor >= minimo && (!inteiro || Number.isInteger(valor))) return valor;
    saida.write('  Valor inválido, tente de novo.\n');
  }
}

export async function perguntarOpcao(perguntador, texto, opcoes, { saida = stdout } = {}) {
  for (;;) {
    const resposta = (await perguntador.perguntar(texto)).toLowerCase();
    if (opcoes.includes(resposta)) return resposta;
    saida.write(`  Responda ${opcoes.join(' ou ')}.\n`);
  }
}

export async function perguntarTexto(perguntador, texto, { saida = stdout } = {}) {
  for (;;) {
    const resposta = await perguntador.perguntar(texto);
    if (resposta !== '') return resposta;
    saida.write('  Resposta vazia, tente de novo.\n');
  }
}
