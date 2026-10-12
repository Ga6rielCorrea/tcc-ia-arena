# Arena

Jogo 2D de arena vista de cima, feito em HTML, CSS e JavaScript puro (módulos ES), sem motor de jogo e sem biblioteca externa.

- O código do jogo fica em `jogo/`. A base fica em `jogo/nucleo/` e não pode ser alterada.
- Cada módulo novo fica em `jogo/modulos/<nome>.js` e exporta `instalar(jogo)`. O arquivo `jogo/modulos/exemplo.js` mostra o formato.
- O contrato da base (jogo, mundo, jogador, entidades, cenas, armazenamento) está no `README.md`, seção "Como escrever um módulo".
- Testes com o executor nativo do Node: `npm run test:jogo`. Os testes de módulo ficam em `jogo/testes/`.
- Para ver um módulo no navegador: `npm run jogo` e abrir `http://localhost:8080/?modulo=<nome>`.
- Não use git: o histórico é gravado automaticamente.
- Não leia nem altere arquivos fora deste repositório.
