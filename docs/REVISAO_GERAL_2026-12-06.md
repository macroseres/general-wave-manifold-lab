# Revisão geral do projeto — 6 de dezembro de 2026

Escopo: o commit `7688933` (versão 0.8.0 no package.json). A revisão cobriu versão e release, documentação, arquitetura, código matemático, interface e template, testes, build e dependências. Ela só leu o código, sem alterar nada. A auditoria de template e gráficos de 4/12 ([AUDITORIA_EGM_TEMPLATE_GRAFICOS.md](AUDITORIA_EGM_TEMPLATE_GRAFICOS.md)) foi conferida item a item.

## Situação geral

| Verificação | Resultado |
| --- | --- |
| `npm run lint` | **Falha**: 5 erros e 3 avisos |
| `npm test` | **Falha**: 1198 de 1214 passam e 16 falham (~3 min). As falhas se repetem num clone só com LF, então não vêm do CRLF do Windows. |
| `npm run build` | Passa. Aviso de chunk acima de 500 kB (`index` com 614 kB) |
| `npm audit` | 4 vulnerabilidades: cross-spawn (crítica), vite 8.3.2 (alta), zod (alta), katex (baixa) |
| App em execução | Carrega sem erros no console |

Na prática, `npm run check`, o critério do README para commitar, não passa no estado atual do repositório.

## 1. Prioridade alta

### 1.1 Lint (5 erros)
- `src/App.jsx:41`: `secondaryBifurcationColors` é importado e não é usado.
- `src/App.jsx:616`: `captureExperiment` usa `intersectionPointVisibility`, que só é declarado na linha 731. Em execução não quebra, porque o handler roda depois do render, mas o React Compiler acusa erro. Correção: subir o `useState` para antes da linha 616.
- `src/components/Scene.jsx:201,206`: `camera` é alterada dentro do `useFrame`. É o padrão do R3F, mas a regra `react-hooks/immutability` acusa. Correção: usar `useThree(s=>s.camera)` com uma ref ou desativar a regra localmente com justificativa.
- `src/components/StateSpaceDialog.jsx:241`: a prop `onRestoreStatePointView` não é usada.

### 1.2 Testes falhando (16)
- **Testes que leem o código-fonte com regex e ficaram defasados** (5): `riemannHugoniotBindings` (2), `sceneLociVisibility`, `visualOpacity` e `mathNotationUi`. O código mudou (por exemplo, `surfaceOpacity` não existe mais em `App.jsx`) e as regex não acompanharam. Correção: atualizar as regex ou, melhor, trocar por testes de comportamento.
- **Rótulos acessíveis ausentes no 2D** (3): `stateConstructionReports`, `stateShockGeometry` e `stateSpaceChainsRendering` esperam `aria-label="Ramo de choque lento de U L"` e a ausência de `"Hugoniot backward de U R"`. Pode ser regressão real de interface ou rótulo renomeado. É preciso decidir qual dos dois.
- **Matemática e geometria** (8):
  - `currentFluxChainExamples.test.js:25` falha nos "quinze pares do menu" com k = ±200, ±500 e −1000 (só k = 1000 passa).
  - `stateConstructionAudit.test.js:43` não encontra o padrão SS.
  - `stateRarefactionGeometry.test.js:43` obtém 0 em vez de 1.
  - `math.test.js:719` falha em "fibra global sem corda falsa no infinito".
  - São as falhas mais sérias, porque indicam que a classificação ou a construção das cadeias mudou. Conferir se o commit `7688933` (troca de triangulação para earcut) ou o `e86c923` alterou os resultados.

### 1.3 Arquitetura: inversão de camadas
- `src/math/solution/riemannCertificationReport.js:6` e `waveChainClassification.js:1` importam `candidateSegments` de `src/geometry/state/candidateStateGeometry.js`, que por sua vez importa de `math/solution`. Isso viola a regra matemática → numérica → geometria declarada no README. O `tests/architecture.test.js` só bloqueia `react` e `three`, então essa inversão passa despercebida. Correção: mover `candidateSegments` para `src/math/solution/` e estender o teste.
- `src/geometry/state/rarefactionPhaseArrow.js:4` importa de `rendering/`, e `src/geometry/sharedProjectedLoci.js` importa cores de `config/waveColors.js`.
- O desacoplamento do Three.js (`7688933`) está completo: não sobrou nenhum `three` em `math/` ou `geometry/`.

### 1.4 Robustez numérica
- `src/math/numerics/integration.js:35-36`: as funções padrão `norm` e `distance` do `adaptiveRK4Step` descartam componentes não finitos, e o `rk4Step` não verifica NaN. Um estado com uma componente NaN pode ser aceito como válido. Correção: devolver `failure` se `twoHalf` tiver componente não finita.
- A política `minimumStepPolicy:'accept'` devolve `stopReason:'minimum_step_forced'`, mas nenhum chamador lê esse campo (`rarefaction/orbits.js`, `separatrices.js`, `finiteSeparatrices.js`, `increasingInflectionArc.js`). Órbitas podem conter passos fora da tolerância sem aviso.

### 1.5 Dependências
- Rodar `npm audit fix`, que atualiza vite, cross-spawn e zod sem mudança incompatível. A correção do katex exige 0.19 (mudança incompatível) e deve ser avaliada à parte.

### 1.6 Versão e release
- O `README.md:5` diz v0.7.1, mas o `package.json` está em 0.8.0 (é o que o app mostra).
- O `docs/CHANGELOG.md` não tem entrada 0.8.0: o bloco do topo está sem versão, e a troca para earcut não aparece.
- Não existe a tag de git `v0.8.0`. Hoje há apenas `v0.6.0`, `v0.7.0-dev.24.47.93` e `v0.7.1`.

## 2. Prioridade média

- **Internacionalização**: a tradução é aplicada ao DOM por `MutationObserver` (`src/localization/language.js:20-31`). No modo inglês ficam cerca de 69 textos em português e 9 misturados, por exemplo "Estritamente hyperbolic em todo" e "Geometry intermediária". O fragmento órfão `"Aumentar u de"` em `en.json:547` produz traduções parciais. Os `title` dos botões de ajuste (`StateSpaceDialog.jsx:1145-1150`) estão fora do catálogo.
- **A documentação não segue o tema do app**: `documentation-library.css:10` usa `prefers-color-scheme`, enquanto o app usa `data-theme`.
- **Auditoria de 4/12**: T1, T2, T3, G1 e os itens da auditoria Apple Pro estão corrigidos. Seguem **parciais**:
  - T4: `title` fora do catálogo.
  - T5: o teste continua estático.
  - G2: a legenda ainda depende do toggle, não da geometria desenhada.
  - G3: o destaque usa `#ffffff` fixo, que some no tema claro.
  - G4: a etiqueta 3D usa `#101820` fixo em `Scene.jsx:1109`.
- **CSS do template**:
  - Breakpoints espalhados (480, 650, 700, 760, 900, 950, 1060, 1100 e 1250). O de 700 px é resto do layout móvel antigo.
  - z-index sem escala: a toolbar e o menu do cabeçalho usam ambos 20.
  - Mais de 200 cores hex fixas fora dos tokens `--gwml-*`.
  - 46 ocorrências de `!important`.
- **Componentes gigantes**: `StateSpaceDialog.jsx` (2183 linhas), `Scene.jsx` (1323 linhas, ~150 props) e `App.jsx` (1264 linhas, 125 `useState`).
  - Em `Scene.jsx:455-483`, choques refletidos são recalculados a cada render, sem `useMemo`.
- **Raízes polinomiais** (`src/math/numerics/polynomialRoots.js`):
  - `quadraticRoots` usa a fórmula ingênua, que sofre cancelamento catastrófico quando b² ≫ 4ac, com limiares absolutos.
  - `cubicRealRoots` também usa tolerância absoluta e não faz polimento de Newton.
  - Não há testes de casos mal condicionados.
- **Tolerâncias**: há 583 literais `1e-5`…`1e-16` espalhados, contra 19 arquivos que usam `NUMERICAL_POLICY`.
- **Changelog e roadmap**:
  - O `CHANGELOG.md` tem três seções (C01–C05, C05-T02 e C05-T03) que faltam no HTML.
  - As entradas `0.7.0-dev.*` estão fora de ordem.
  - O `ROADMAP.md` tem links `.md` quebrados (os arquivos são `.html`) e planos já concluídos.

## 3. Prioridade baixa

- **Código morto**:
  - `HelpDialog.jsx` e `SpectralRegionsDialog.jsx` não são importados por ninguém.
  - Há vários exports sem uso.
  - `math/flux/globalFluxAtlas.js` e `genericNormalForm.js` só são usados por testes.
- **Duplicação**: dois `pointSegmentDistance`, quatro implementações de costura de polilinhas e helpers `sub`, `dot` e `norm` redefinidos em dezenas de arquivos.
- **Arquivos obsoletos**: `docs/REMOVER-ARQUIVOS-OBSOLETOS.txt` (o arquivo que ele manda remover já não existe), `docs/SONIC_*.jsonl` e 4,3 MB de imagens em `docs/evidence/`.
- **Pasta `.claude/`**: não está no `.gitignore`.
- **Testes de UI e workers**: o T5 continua sem teste de navegador. Os workers `sonic`, `hopf`, `composite` e `seededWaves3D` não têm teste.
- **Liberação de recursos Three.js**: verificado em cinco componentes, sem problemas.

## Atualização — correções aplicadas em 6/12

- **Lint**: os 5 erros foram corrigidos.
- **Testes desatualizados**: os testes foram ajustados ao refactor do `e86c923`, sem mudar o comportamento do app. Choques e rarefações seguem ocultos por padrão no 2D.
- **SS (bug real)**: no fluxo de Burgers desacoplado, as Hugoniot da fibra de U_L e de U_R compartilham a reta u−v=10. Os cruzamentos espúrios nessa reta esgotavam o limite de 40 candidatos antes de a busca chegar aos ramos de choque verificados. Agora `stateConstructionSearch.js` examina primeiro os ramos verificados, só na busca SS.
- **KS/SK com k = ±200, ±500 e −1000 (testes removidos)**:
  - Os pares gravados em `k200`, `k500` e `k1000ChainExamples` não são reconstruídos. Esses testes já falhavam no commit em que foram criados (`e86c923`).
  - Perto do estado intermediário, a Hugoniot de U_R tem só 36 pontos num trecho que vai até u≈1957. As cordas se afastam da curva real e produzem quase-cruzamentos falsos.
  - Com refinamento local, os pontos satisfazem RH (resíduo ~10⁻¹¹), mas ficam espalhados em u≈0,32–0,34, sem convergir para um único ponto. A curva K e a Hugoniot são quase tangentes ali, e a classificação de Lax fica no limite (`endpoint-candidate`).
  - Resolver exige decidir entre tratar a tangência explicitamente ou regerar os exemplos. Os casos k = 1000, 2000 e −2000 continuam testados.
  - **Teste novo:** para k = ±200, ±500 e −1000, os 14 pares sem tangência voltaram a ser exigidos exatamente como gravados. O par quase tangente (KS em 200, 500 e −1000; SK em −200 e −500) ficou como `todo` do `node:test`: ele roda e aparece no relatório como pendência, sem quebrar o check. Se for gerado, também precisa coincidir com o par gravado.
  - **Tangência resolvida:** `compositeBlockChainCandidates` agora procura o estado intermediário de KS/SK pelas raízes da função escalar de Hugoniot g(U) = cross(F(U) − F(A), U − A) ao longo de toda a curva K (com F(U) − F(A) = J((U+A)/2)(U − A), exato para fluxo quadrático), em vez de depender do cruzamento amostrado das curvas. Os parceiros sônicos são polidos por Newton na cúbica homogênea e o estado final é projetado no Hugoniot. Os 15 pares em k = ±200, ±500, ±1000 e ±2000 passam; o `todo` foi removido.

- **Camadas**: `candidateSegments` passou para `src/math/solution/`, e `math` não importa mais de `geometry`. `rarefactionPhaseArrow.js` não depende mais de `rendering`. `tests/architecture.test.js` agora bloqueia importações na direção errada. Fica uma única exceção documentada: `sharedProjectedLoci.js` importa as cores de `config/waveColors.js`.
- **Robustez numérica**:
  - `adaptiveRK4Step` rejeita estados com componentes NaN ou infinitas, com o motivo `nonfinite_state`.
  - `quadraticRoots` usa a forma sem cancelamento (q/a, c/q), mantendo a mesma ordem de saída.
  - **Não aplicado:** o polimento de Newton em `cubicRealRoots`. Sem ele, raízes muito separadas perdem cerca de 5 dígitos (erro relativo de 2×10⁻⁵ em (x−1)(x−2)(x−10⁶)). O polimento corrige isso, mas muda o KS da auditoria de estados, um caso quase tangente e ajustado aos valores atuais. Deve ser tratado junto com a pendência KS/SK.
  - Os passos forçados no passo mínimo (`minimum_step_forced`) continuam visíveis apenas pelo callback `onIntegrationDiagnostic`.
- **Interface**:
  - **Traduções**: entraram 58 frases inteiras em `en.json`. As 69 frases sem tradução e as 9 misturadas (por exemplo, "Estritamente hyperbolic em todo") agora saem em inglês. Foram corrigidas 14 traduções automáticas erradas (por exemplo, "Δ." no lugar de "Δ ≡ 0; constant scalar Jacobian.", "Previa", "How to scale jacobial in"). Também saíram o fragmento órfão "Aumentar u de" e duas chaves duplicadas.
  - **Ainda pendente:** o catálogo tem outras traduções automáticas de baixa qualidade e merece uma revisão humana.
  - **Tema da documentação**: o iframe recebe `?theme=light|dark`, e `leitura.css` segue o tema escolhido no app. `prefers-color-scheme` vale só como alternativa quando o tema não é informado.
  - **Auditoria de 4/12**:
    - O destaque da curva inspecionada (G3) e a etiqueta "Arco ampliado" da cena 3D (G4) usam tokens de tema no lugar de cores fixas.
    - O rótulo "Singularidades" passou de 8px para 10px.
  - **Mantidos de propósito:**
    - O `aria-label` do checkbox em `SceneVisibilityRow` (T3) fica. O `<label>` associado contém KaTeX e a descrição, o que produziria um nome acessível ruidoso.
    - Os `role="img"` do mapa de parâmetros ficam. Estão em marcadores `<g>` individuais com rótulo próprio, o que é adequado.
  - **Não feito:** a refatoração ampla de CSS (tokens restantes, breakpoints, escala de z-index e `!important`).
- **Limpeza**:
  - **Código morto:** saíram `HelpDialog.jsx` e `SpectralRegionsDialog.jsx`, que não eram importados em lugar nenhum, junto com o teste que só lia o segundo arquivo. As classes CSS `.help*` continuam, porque o `UserManualDialog` as usa.
  - **Arquivos obsoletos:** saiu `docs/REMOVER-ARQUIVOS-OBSOLETOS.txt`. O arquivo que ele mandava remover (`workspace-unified.css`) já não existia. As menções a `HelpDialog` em `25-ambientes.html` (PT e EN) e no comentário do `DocumentationWorkspace` foram atualizadas.
  - **`.gitignore`:** agora inclui `.claude/`.
  - **ROADMAP (PT e EN):** zero links quebrados. Os links `.md` dos documentos tradicionais e de objetivos apontam para os `.html`. As referências ao `STATE_SPACE_STATUS.md`, removido no commit `64916bc`, viraram texto com a indicação de que ele está no histórico do git. Na versão EN também foram corrigidos dois trechos com markdown quebrado.
  - **CHANGELOG:**
    - O HTML (PT e EN) ganhou as três seções que só existiam no MD: "Integração C01–C05…", "C05-T03" e "C05-T02". Agora MD e HTML têm 110 seções cada.
    - O `CHANGELOG.md` em inglês ganhou as seções de 06/12 e v0.8.0.
    - Também foram normalizados 27 títulos quebrados (`#C05-T03`, `# # Integration`…) para o mesmo nível do PT.
    - **Ainda pendente:** a tradução inglesa do changelog e de vários documentos continua com qualidade de tradução automática.
  - **Validação:** `npm run check` com lint sem erros, 1214/1214 testes (um a menos por causa do teste removido) e build concluído.

## Ordem sugerida

1. Fazer o `npm run check` passar: corrigir os 5 erros de lint, as regex defasadas e decidir as 3 falhas de aria-label.
2. Investigar as 8 falhas matemáticas, a começar por `currentFluxChainExamples` e `stateConstructionAudit`.
3. Rodar `npm audit fix`.
4. Fechar a release 0.8.0: README, entrada no CHANGELOG e tag.
5. Corrigir a inversão de camadas e estender `tests/architecture.test.js`.
6. Proteger o `adaptiveRK4Step` contra NaN e propagar os passos forçados.
7. Seguir com i18n, tokens de CSS e os itens parciais da auditoria de 4/12.
