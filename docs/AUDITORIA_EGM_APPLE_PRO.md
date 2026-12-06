# Auditoria EGM do template Apple Pro

Auditoria da implementação existente em 6 de dezembro de 2026. O escopo inclui Estados, Variedade, Físico, Parâmetros, Documentação e o cabeçalho compartilhado. A referência Apple Pro foi aplicada como critério de hierarquia visual, densidade, previsibilidade dos controles, foco e contraste. O método combina revisão da implementação, um parecer independente em contexto novo e verificação no navegador integrado. A revisão independente se concentrou em Físico, Parâmetros e Documentação. O relatório anterior forneceu os cenários de regressão de 2D e 3D.

## Achados prioritários

| Prioridade | Área | Evidência | Critério de aceitação |
| --- | --- | --- | --- |
| Alta | Parâmetros | No tema claro, **Referência** mostra instruções de 11 px em `#9eafbf` sobre branco. O contraste medido é **2,25:1**. Outras linhas de ajuda e resultados na mesma folha também têm tons claros fixos. [CSS do painel](../src/styles/workspace-panel-content.css#L352) | Usar tokens semânticos para ajuda, resultados e estado de seleção. Confirmar contraste de texto pequeno de pelo menos 4,5:1 nos dois temas. |
| Alta | Parâmetros | O diagrama recebe foco. O teclado move e amplia o mapa, mas a seleção da célula só é feita pelo ponteiro. [Navegação do mapa](../src/components/ParametersWorkspace.jsx#L97) · [Elemento interativo](../src/components/ParametersWorkspace.jsx#L250) | Com foco no mapa, deslocar o cursor e selecionar uma célula pelo teclado. Anunciar a célula e manter a aplicação dos coeficientes como ação explícita. |
| Média | Documentação | Ativar **Arcos de rarefação lenta e rápida** no Glossário com Enter abre o capítulo, mas devolve o foco ao `BODY`. Reproduzido no tablet. [Navegação ao capítulo](../src/components/DocumentationWorkspace.jsx#L117) | Após abrir o capítulo, focar o item ativo no índice ou o leitor. A próxima tecla Tab deve continuar a partir desse destino. |
| Média | Documentação | Links internos do conteúdo podem navegar o iframe sem atualizar o capítulo ativo, o título acessível e o endereço compartilhável da aplicação. A busca por corpo também usa um fallback silencioso se o índice falhar. [Carregamento da busca](../src/components/DocumentationWorkspace.jsx#L75) · [Estado e leitor](../src/components/DocumentationWorkspace.jsx#L108) | O capítulo, o item ativo e o endereço devem acompanhar um link interno. Distinguir carregamento, falha do índice e zero resultados. Esses dois cenários foram identificados no código. |
| Média | Físico | A área principal dentro da navegação é anunciada como `dialog`. O cursor dos gráficos aceita setas, mas a leitura usa `role=group` sem anúncio das mudanças. [Área do Físico](../src/components/PhysicalSpaceDialog.jsx#L131) · [Leitura do cursor](../src/components/PhysicalCursor.jsx#L40) | Usar semântica de região na vista integrada e anunciar, durante interação pelo teclado, os valores do corte e dos lados dos saltos sem mover o foco. |
| Média | Estados e Variedade | Em 1024 × 768, as barras ocupam duas linhas e medem **78 px no 2D** e **82 px no 3D**. Os botões menores medem 30 × 30 px. O painel e as barras já ficam em áreas distintas, mas a quantidade de ferramentas simultâneas reduz a área útil dos gráficos no tablet. [Barra do 2D](../src/components/StateSpaceDialog.jsx#L1902) · [Barra do 3D](../src/components/Scene.jsx#L1257) | Preservar acesso direto aos comandos frequentes. Agrupar ajustes secundários quando a largura exige quebra e conferir o teclado e o toque sem barra horizontal. |
| Média | Estados | Algumas etiquetas de curva ainda usam fundo e sombra escuros fixos no próprio JSX, inclusive no tema claro. Essas cores ficam fora do sistema de tokens. [Etiquetas das curvas](../src/components/StateSpaceDialog.jsx#L2017) | Usar cores de contraste por tema e conservar um fundo discreto apenas onde a curva interfere na leitura. Conferir Plano e Disco com KK e BT. |
| Baixa | Variedade | A redução de fonte da categoria **Singularidades** depende do texto em português no atributo `aria-label`. A regra deixa de corresponder quando o idioma troca. [Regra do sidebar](../src/styles/workspace-layout.css#L387) | Usar o identificador estável da categoria e conferir o rótulo nas duas línguas no tablet. |

## Regressões conferidas

- **Sidebars e barras de ferramentas.** Em 1920 × 1080, 1366 × 768 e 1024 × 768, a largura do documento acompanhou a janela nas cinco áreas. No tablet, o sidebar de Estados e de Variedade terminou em x=393, e as duas barras de ferramentas começaram em x=413. A medição foi feita com o painel aberto.
- **Retorno de foco.** Enter em **Recolher painel** devolveu o foco para **Expandir painel** em Estados e Variedade.
- **Físico.** A KK abriu no tablet com a barra vertical, os controles alinhados e os gráficos lado a lado. A organização já dá precedência ao gráfico e aos perfis. Os achados do Físico são de interação por teclado e semântica.
- **Temas.** Comparei as áreas gráficas no escuro e Parâmetros e Documentação no claro. O teste de contraste reportado acima usou os valores computados da interface clara. A matriz visual completa de todos os estados de cada área, nos dois temas e idiomas, fica no teste de aceitação das correções.
- **Testes.** Os oito testes existentes de layout e acessibilidade passaram. A perda de foco no Glossário foi observada no navegador apesar desses testes.

## Ordem de correção

1. Corrigir contraste e seleção por teclado em **Parâmetros**. Corrigir o destino do foco no **Glossário**.
2. Sincronizar navegação e busca em **Documentação**. Corrigir a semântica e os anúncios do cursor no **Físico**.
3. Consolidar a densidade das toolbars, as cores das etiquetas e os seletores do sidebar. Repetir os cenários com desktop, tablet, claro, escuro e os dois idiomas.

## Referências

- [Auditoria anterior do template e gráficos](AUDITORIA_EGM_TEMPLATE_GRAFICOS.md)
- [Apple HIG — Designing for macOS](https://developer.apple.com/design/human-interface-guidelines/designing-for-macos/)
- [Apple HIG — Sidebars](https://developer.apple.com/design/human-interface-guidelines/sidebars)
- [Apple HIG — Toolbars](https://developer.apple.com/design/human-interface-guidelines/toolbars)
- [Apple HIG — Focus and selection](https://developer.apple.com/design/human-interface-guidelines/focus-and-selection/)
- [Apple HIG — Color](https://developer.apple.com/design/human-interface-guidelines/color)
