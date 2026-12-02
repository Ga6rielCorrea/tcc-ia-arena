# Roteiro da parte à mão (3 módulos)

Ordem do sorteio: **p5-painel-tempo → p1-patrulheiro → p6-chaves-portas**.

## Antes do primeiro módulo

1. Preencha a ficha do participante: `C:\Users\gabri\Documents\arena\dados\participante.md` (anos de experiência, JavaScript, tempo de uso de IA). Ela entra na Seção 4.4 do artigo.
2. Confira que a fila da IA terminou (o cronômetro recusa começar enquanto ela roda).

## Regras durante cada módulo

- Sem IA nenhuma: Claude Code fechado no arena, IA do editor (Copilot etc.) desligada, e sem perguntar nada do módulo para mim. Documentação e fóruns podem.
- Não abra a bateria (`tcc-ia-jogos-avaliacao`) nem os ramos `ia/*` antes de terminar o seu módulo: a IA também não viu a bateria, e a versão dela você só olha na avaliação final.
- Pausas (comer, reunião, conversar comigo sobre outra coisa): `pausa` e depois `volta`.

## Comandos (num terminal na pasta `C:\Users\gabri\Documents\tcc-ia-jogos-planos\manual`)

| Quando | Comando |
|---|---|
| Começar | `node cronometro.mjs inicio p5-painel-tempo` (mostra o caminho da especificação) |
| Ver no navegador | na pasta do arena: `npm run jogo` e abrir `http://localhost:8080/?modulo=painel-tempo` |
| Pausar / voltar | `node cronometro.mjs pausa` / `node cronometro.mjs volta` |
| Achou que terminou | `node cronometro.mjs entrega` (roda a bateria e pergunta os 2 itens visuais) |
| Corrigiu algo reprovado | `node cronometro.mjs avaliar` |
| Tudo aprovado | `node cronometro.mjs fim` (pergunta quanto tempo você acha que levou) |
| Ver em que pé está | `node cronometro.mjs status` |

## Logo depois do `fim` de cada módulo

```
node C:\Users\gabri\Documents\tcc-ia-jogos-planos\avaliacao-final\avaliar-versoes.mjs tudo p5-painel-tempo
```

Ela abre a versão da IA e a sua no navegador (porta 8081, sem mexer no repositório), pergunta os 2 itens visuais da versão da IA, aplica o checklist de interação nas duas e calcula as métricas. `... avaliar-versoes.mjs status` mostra o que falta.

Repita para `p1-patrulheiro` (`?modulo=patrulheiro`) e `p6-chaves-portas` (`?modulo=chaves-portas`).
