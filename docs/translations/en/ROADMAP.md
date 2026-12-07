# Roadmap

#" Technical State of Integration - 10/11/2026

The C01–C05 diagnoses and regressions are gathered in the literature. `main`The inspection header uses the same detailed diagnostic evaluation: incompatibility, inconclusion or uncertified numerical compatibility.

Historical mentions to open stages, future priorities or to PR #2 without integration do not describe the current Git state: PR #2 was integrated into 03/11/2026 `716d927`The closure of a delimited audit does not mean completion of the work in the space of states or authorization for new mathematical developments.

The limits L1 (RS/SR summary of tests needed without necessarily solved Liu), L2 (without global proof of arc connectivity) and L4 (without automatic generation of `internalLiuArcs`The backward tests of K verify the attribution of evidence to the shock, not a complete RK reconstruction. `entropyCertified:false` remains unchanged.

# Traditional construction — C01–C05 finite audit (04/11/2026)

-**C01 — Independent uniform diagnosis (formally closed on 04/11/2026):** classification by segment and chain, nine spectral configurations, sonic and degenerate boundaries, HR at declared speed, preservation of violations sampled, continuity of junctions and global ordering of speed intervals.
**C02 – Integration into the interface and selection:** Closed after full and visual validation informed by the responsible. `npm run check` *C02-T02 closed:** diagnoses separated in fields, with breaks adapted to the narrow panel; `npm run check` The other two states have automated tests, but were not visually checked. `npm run check` The selection and builders remain unchanged; C02 still requires explicit decision to close.
- * C03-T01 closed:** audit of the criteria sampled direct/inverse and three RS regressions; validation of 923/923 tests. `npm run check` No global entropic certification, automatic exclusion of candidates or selection change. `npm run check` With approved ESLint, 932/932 tests approved and built completed. `necessary-tests-passed`; absent, inconclusive or unknown reports result in a lack of information about the subject. `prerequisites-unverified`, preserving the priority of violations and `entropyCertified:false`Four C03-T04 regressions added and legate expectation adjusted. `npm run check` With ESLint approved, **936/936 tests**, built completed; WebSocket 24678 non-blocking warnings and chunk size.
- * C04 – T04, after local validation of 949/949 tests, lint and build. `composite-chain` *C04-T02 closed (04/11/2026):** three regressions for KR cover positive sonic shock with RH and Lax weak, preservation of orientation/junction/internal evidence and inconclusion in the absence of Liu. `rhResidual` Local validation sent by the responsible: `npm run check` with approved ESLint, **939/939 tests** and built completed; WebSocket 24678 non-blocking warnings and large chunks.
- * C04-T03 – Liu's isolated evaluator for internal shocks K (validated on 04/11/2026):** created `src/math/solution/internalCompositeShockLiu.js` to verify orientation, family, sonic junction, weak local prerequisites RH/Lax and extremes of the informed arc, evaluating direct to K to the left (R–S, sonic minus) and inverse to K to right (S–R, sonic plus). `tests/internalCompositeShockLiu.test.js`: five cases of rejection/inclusion and two positive cases of numerical execution on intermediate points corrected by HR. `6b70b12`: `npm run check` with approved ESLint, **946/946 tests** and built completed. `entropyCertified:false`.The evaluator remains isolated, without automatic association with candidates, selection or interface.
- * C04-T04 – Individual Association of Liu to internal shocks K (closed on 04/11/2026):** `waveChainClassification.js` only evidence `internalLiuArcs` explicitly assigned by block and segment index, family, orientation and status `numerically-connected`; global evidence of chain is not transferred to K. Three new regressions cover no propagation, correct association with shock and rejection of inadequate provenance. `7ceec17`: ESLint approved, **949/949 tests** and built Vite completed. `numerically-connected` is a supplier's provenance statement, not a global demonstration of connectivity; there is no entropic certification, automatic exclusion or selection change.
- * C05-T02 – Inverse RK regressions and inconclusive provenance (validated on 04/11/2026):** two tests added to the literature `tests/internalCompositeShockLiu.test.js`, covering Liu backward attribution to the K shock of RK and rejection of absence, incompatible orientation/family/index or inconclusive continuation. `entropyCertified:false`. **C05-T02 closed; C05 still open for final consolidation of the limits.
- **C05 — Regressions and limitations:** initiated on 11/04/2020 by authorization. `waveChainClassification.js`, `internalCompositeShockLiu.js`, `physicalChainEvidence.js` and the tests `waveChainClassification.test.js`, `internalCompositeShockLiu.test.js`, `physicalChainEvidence.test.js`. Coverage observed: C01 (nine signatures, RH, continuity/velocities, sonic/degenerate spectrum), C02 (diagnosis and informative screening), C03 (Liu by SS shock and RS/SR orientation), C04 (K-oriented Liu, attribution and rejection of inadequate provenance). `physicalChainEvidence` does not require Liu solved for `necessary-tests-passed`; the status must be interpreted strictly as a subset of necessary checks, without approval Liu or entropy. `numerically-connected` is a given label and does not prove global connectivity; the tests cover association/sample, not an independent topological validation. `internalLiuArcs`The validation of 949/949 tests refers to the previous local execution; **no new test was performed in this audit**. `main`.

## C05-T03 — Final consolidation of evidence and limits (04/11/2026)

**Scope completed:**Finite audit C01–C05 of the traditional construction in the state space, limited to diagnoses and regressions, without changing selection, constructors, interface or 3D variety. `npm run check`, **951/951 tests**, ESLint and built approved (C05-T02).

| Evidence | Reach demonstrated | Explicit limitation |
| --- | --- | --- |
| C01: HR, spectrum, Lax and chains | Nine quadratic signatures, wave checks, junctions and sampled ordering | Local / necessary conditions; do not imply admissibility or completeness |
| C02: interface and screening | Informational diagnosis and preserved selection | Do not filter, reject or certify candidates automatically |
| C03: Ordinary Liu | RS/SR guidelines and two SS shocks evaluated separately; preserved inconclusive evidence | Liu is sampled; in RS/SR `necessary-tests-passed` may not include solved Liu |
| C04: choques internos K | RH/Lax weak prerequisites, sonic orientation and direct/inverse Liu for assigned arcs | Arco `numerically-connected` is declared provenance, without independent evidence of global branch |
| C05: regression | KR and RK integration tests, including absence and provenance incompatibility; 951 approved local tests | The usual builders do not emit automatically `internalLiuArcs` |

*Lacunas reminiscent:** L1 (restricted semantics of `necessary-tests-passed` in RS/SR), L2 (global connectivity not demonstrated), L4 (absence of automatically assigned K arcs). `entropyCertified:false` These issues are documented limitations,** not new automatic tasks**.

**State:** C05-T03 completed documentaryly; C05 and the C01-C05 plan wait for explicit decision of formal closure. `main` authorized.

**C01 limits:** necessary, numerical and local verifications; do not demonstrate global weak solution, completeness, admissibility of Lax/Lius, viscous or kinetic profile. `main` not create additional steps outside C01–C05.

#Aba Parameters — Geometric Class Exploration (Decision Approved on October 31, 2026)

**Objective:** to maintain the ten coefficients of the general quadratic flow, without eliminating them, and to allow classifying the current flow and to locate examples by mathematical properties.

## Mathematical contract and interaction

- Modelo: `F=(a20 u²+a11 uv+a02 v²+a10 u+a01 v, b20 u²+b11 uv+b02 v²+b10 u+b01 v)`; all ten coefficients remain editable.
- Para `DF=[[A,B],[C,D]]`, calcular exatamente `Delta(u,v)=(A-D)²+4BC`The projection of the coincidence in the state space is: a real polynomial with a maximum of two**. `Delta=0`; to distinguish this projection from the geometric survey `mathcal E` to the characteristic surface `mathcal C`.
- To classify separately (i) the effective degree and the algebraic type of the equation `Delta=0`, (ii) the real set (real ellipse, hyperbole, parabola, ponto, rival/parallel/coincidente lines, straight, void, whole plane and other relevant degenerations), and (iii) the spectral domains `Delta>0`, `Delta=0`, `Delta<0`. Do not equate the elliptical region of the system.
- In the points `Delta=0`, distinguir `DF=lambda I` (two proper directions) of non-semi-simple double eigenvalue (one proper direction).
- To show for each statement the mathematical criterion, the conditions and the level of evidence:**exact/certified**,**numerical**,**inconclusive** or **unevaluated**.
- Side panel: editing the coefficients; section "Research features" with compatible filters; section "Diagnosis" of the current flow; section "Classified examples" with prior confirmation and before applying.
- Presets must contain the**ten coefficients**, verified properties, reproducible proof/test and validity limits.
- Reuse the already existing algebraic classifiers and atlases; maintain the flow `matemática → numérica → geometria → visualização → UI`. Do not introduce scientific calculations as an exclusive logic of the React component.

## Closed implementation plan (P1–P3 closed on 03/11/2026)

| Etapa | Entrega | Acceptance |
|---|---|---|
| **P1 — Mathematical classification (closed on 03/11/2026)** | Pure classifier `Delta`, real geometry of coincidence, degenerations, spectral regions and structure of autovectors in the coincidence points | Positive/negative cases and degenerate limits tested; invariants and reproducible decisions |
| **P2 — Diagnosis in the panel (closed on 03/11/2026)** | Show current flow classification, justifications, local states and global/local distinction in the Parameters tab, with colletable sections | No regression of graphs, coefficients or interaction; visible inconclusive states |
| **P3 — Search and catalog (closed on 03/11/2026) | Filters by characteristics, certified examples of ten coefficients, previous, compatibility validation and confirmed application | Tested examples, impossible filters and changes only after confirmation |

**P1 closed on 03/11/2026:** local validation `npm run check` approved (ESLint, 896/896 tests, 15 tests P1, built Vite). `main`.

**P2 closed documentaryly on 03/11/2026 (expressed authorization):** global and local diagnoses integrated to the Parameters → Flow tab, collected by default, with results, criteria and evidence; without alteration of the mathematical nucleus of P1. `npm run check` Tests and inspection are not global mathematical certification. `main`.

Three specific tests of P3 approved; local validation reported with ESLint, **899/899 tests** and production build approved. `main`.

* Stoppage rule:** close P1–P3 after testing, reviewing and documentation of limitations; not creating infinite P4 or subtasks by its own initiative.


# Scientific direction and reading of history

The traditional phase GWML-T01–T08 was **closed within the scope approved on 27/10/2026**; consult the matrix of 16 entries in `STATE_SPACE_STATUS.md` (removed in commit 64916bc; see git history). The subsequent interactive integration was consolidated in October 28, 2026; the geometric/topological investigation is a distinct phase.](traditional/IMPLEMENTACAO_16_CADEIAS.html) does not imply the existence of a solution for all the data.](traditional/CLASSIFICACAO_DOS_SALTOS.html) The availability of the constructors and the scientific coverage must be registered by default; the catalog does not imply 16 solutions for each initial data.

Priority of updated documentation: first develop and review the [traditional construction]](traditional/README.md)The topological layer will then be consolidated, object by object.

The main objective is to build and visualize in wave manifold the solutions of the Riemann problem, in correspondence with the spaces of states and physics, and to study their classifications by parameters.](OBJETIVOS_E_ESCOPO.html).

The versions below record historical and flat stages; they are not a complete inventory of the current state. `src/math/solution/`This does not mean closure of scientific validation or global coverage of the solutions.

Current priority: to consolidate the documentation and its traceability; to record references and hypotheses of the constructions in the space of states; to develop and validate their surveys to the variety and physical correspondence; to expand the classification by parameters.

# Traditional interactive integration — four deliveries (27/10/2026)

The exploration of branches has its own option, initially deactivated; the Hugoniots designed by π maintain their independent controls.

The priority is to choose states in the graph, build candidates, select and inspect the complete chain, regardless of the wave manifold view.

- **Department 1 — audit:** completed and approved; gaps in explicit construction, selection, reports and complete representation of the segments.
- **Department 2 — completed integration:** Build/rebuild action, explicit graphical positioning, invalidation by problem data, inspection and comparison by waves, available reports without candidates, framing of all segments and independent layer of shock arcs.
-**Department 3 — functional and mathematical validation completed in the numerical scope:** the 13 positive examples were selected and designed in the browser; the regression of the real component covers all 13.
- **Department 4 — documentation and technical closure completed:** instructions, study of resolution, reports by contact/compound attempt, evidence matrix and limits recorded in `STATE_SPACE_STATUS.md`; no new task or functionality of the variety was opened.

See the integration record (`STATE_SPACE_STATUS.md`, removed in commit 64916bc; see git history) for use, evidence and limitations.

The regression reproduces the states and coefficients of the capture that revealed the gap.

# Finite plan for the closure of traditional construction — GWML-T01 to T08 (27/10/2026)

**Finality:**closes the traditional construction phase of Riemann solutions for the general quadratic flow of two states, in states and physics spaces, in an explicit numerical and mathematical scope**. `traditional/`.

## Three goals and final deliveries

1.**Construction in the space of states:** represent the blocks R (rareaction), S (shock), C (contact) and K (compound), its branches, intermediate states and closing equations; maintain the formal catalog of the 16 combinations, with availability and limitations per regime.
2.**Classification and admissibility:** separate conservation/HR, spectrum, nine types of jumps and sonic boundaries, Lax, Liu, pairs of entropy, regularized profiles, kinetics and physical ordering.
3. **Realization in physical space:** reconstructing the autosimilar profile `U(x,t)` from the same validated chain** in the states, with shocks, contacts, fans, levels, unfolded composites and treatment of coincident speeds; not to manufacture physical sections when the construction is inconclusive.

## Numbered tasks — closed set

| Tarefa | Objective | Delimited deliveries | Closure criteria |
|---|---|---|---|
| **GWML-T01** | Preparation | Audit of traditional construction and identification of gaps | **Enclosed** according to the project's history |
| **GWML-T02** | 1 e 3 | RR chain: joint broker, reintegrated fans, physical performance and tests | **Enclosed** in a delimited numerical scope |
| **GWML-T03** | 1 e 3 | RS, SR, SS chains: correction, reconstruction, diagnosis and IC | **Enclosed**; registration in `STATE_SPACE_STATUS.md` |
| **GWML-T04** | 1 | Consolidate and validate RC, SC, CR, CS** only for constant direction and velocity contacts**, already implemented; confer closure, orientation, linear degeneration, negative cases and integration in the states | Five patterns with reproducible evidence and explicit limits; variable direction contacts are outside this framework |
| **GWML-T05** | 1 | Consolidate RK, KR, SK, KS and review CK, KC, KK, without presupposing non-existent positive cases; verify internal definition of K, sonic junctions, RH, branches and ordering; record pattern coverage | Seven K entries with verifiable diagnostics; cases without positive quadratic example remain unvalidated**, without blocking the closure |
| **GWML-T06** | 2 | Integrate the classification of the nine jumps and borders with separate records of HR, Lax, Liu, entropy, profiles and kinetics, preserving `não avaliado`, `inconclusivo` e `não aplicável`; testing violations and not inferring admissibility of sampling | Coherent and tested diagnostics in supported cases; no general certification claims; non-parametrized physical models identified explicitly |
| **GWML-T07** | 3 | Review the physical realization of the 16 entries of the** catalog when constructible**, including K unfolding, contacts, coincident edges, null amplitude, ordering, shared selection between views and negative examples | Reproducible profiles for supported cases, without fictitious profiles for inconclusive inputs; states–physical consistency tests |
| **GWML-T08** | 1, 2 e 3 | Integrated validation and closure: final matrix of the 16 entries, traceability definition→test→view, execution of lint/test/build and registration of scientific exclusions | Single coverage report, automated verifications approved and explicit decision to close the traditional phase |

**Execution rule (historical record of planning):** the inclusion of T04–T08 in the plan did not constitute an authorization for execution. `STATE_SPACE_STATUS.md`Tests, corrections and documentation required for delivery remain within the corresponding task; do not receive new GWML-T numbers.

**Defects that prevent approved criteria must be corrected within the open task**; problems outside the scope remain in the final report as limitations or future research, without automatically reopening the phase.

The classification of the nine jumps does not match the admissibility.

**Operational references:** [contract of 16 chains](traditional/IMPLEMENTACAO_16_CADEIAS.html), [chains and admissibility](traditional/CADEIAS_E_ADMISSIBILIDADE.html), [classification of jumps](traditional/CLASSIFICACAO_DOS_SALTOS.html), state of implementation (`STATE_SPACE_STATUS.md`, removed in commit 64916bc; see git history) and [scientific objectives](OBJETIVOS_E_ESCOPO.html).

## v0.6.0 — Foundation

- Repository hygiene and GitHub CI.
- Scientific architecture and numerical conventions.
- Decomposition of the original mathematical core into domain modules.
- Compatibility facade for the pre-refactor API.
- LaTeX reference structure and ADR workflow.
- Scientific design tokens without changing current behavior.
- Preserve the existing mathematical regression suite.

## v0.6.x — Foundation maintenance

- Fix regressions only; avoid adding new mathematical scope.
- Complete formula-by-formula verification of the legacy mathematical notes before declaring the LaTeX reference authoritative.
- Consolidate named numerical tolerances where this can be done without changing results.

## v0.7.x — Mathematical core

- Formalize the public flux/model interface beyond the current quadratic preset.
- Expand invariant/residual tests for the general quadratic flux.
- Make chart-transition conventions and the meaning of the current `tau` coordinate explicit in the mathematical reference.
- Retire compatibility-facade imports from new code; keep the facade only for migration until removal is explicitly versioned.

### v0.7.0-dev.9 — State space

- [x] Implement canonical `pi_-` and `pi_+` projection functions.
- [x] Add a dedicated `(u,v)` view for the selected point `P` of the wave manifold.
- [x] Keep state-space rendering downstream of math and geometry adapters.
- [x] Document that complete wave curves will be projected from validated wave objects, not recomputed by the view.
- [ ] Add complete rarefaction/Hugoniot/composite curves when their reusable mathematical representations are available.

## v0.7-dev.8 — Rarefaction visualization

- Close the rarefaction block visually without changing its validated mathematics.
- Show all four infinity half-separatrices in the reciprocal local chart with physical-time orientation and branch identity.
- Keep projective-boundary branches out of the finite chart when no finite representative exists.
- Keep visualization components downstream of math and geometry adapters.

### v0.7.0-dev.7 — Documentation continuity and solution spaces
- [x] Distinguish wave manifold `W`, state space `(u,v)`, and physical space `(x,t)`.
- [x] Document `pi_-`, `pi_+`, and the future solution map `U(x,t)`.
- [x] Start an incremental user-manual source alongside the mathematical and technical documentation.
- [x] Implement the dedicated state-space view after its mathematical/geometry interface is specified and tested (implemented in dev.9).
- [ ] Implement physical-space Riemann solutions only after the required wave constructions are validated.

## v0.8.x — Geometry and local analysis

- Introduce `src/geometry` and separate sampling/meshing from equations.
- Strengthen local-chart inspection, singularity classification and separatrix validation.
- Prepare compactification/blow-up infrastructure.
- Add reproducible experiment/state export.

## v0.9.x — Wave constructions

- Hugoniot families and projections.
  - [x] Fixed-state forward/backward fibres and global chart continuation.
  - [x] Spectral regions, signatures and strict Lax classification.
  - [x] Lax-class geometry in the wave-manifold view.
  - [x] Project the same classified Hugoniot segments to state space with explicit `pi_-` / `pi_+` choice.
  - [x] Close the Hugoniot block before starting composite-wave saturation (dev.24.19).
- Composite-wave constructions.
  - [x] Fix canonical forward/backward saturation definitions and the constructions `K_- = sat_forw(R) ∩ S^-`, `K_+ = sat_back(R) ∩ S^+` (dev.24.20).
  - [ ] Build numerical saturation leaves independently of rendering.
  - [ ] Continue the sonic intersections as composite curves and validate branch selection.
  - [ ] Project validated composite curves to state/physical views only after mathematical closure.
- Additional sonic/hysteresis/Hopf objects only after their definitions are documented and tested.

## v1.0.0

Stable mathematical conventions, reproducible experiments, documented architecture, validated core objects and a stable research workflow.

### v0.7.0-dev.6 — Local chart and geometry
- [x] Introduce a geometry layer independent of React/Three.js.
- [x] Inspect the infinity saddle directly in `(eta,Z)`.
- [x] Preserve all four local half-separatrices without fake finite-chart projection.

### v0.7.0-dev.10 — Rarefaction in state space
- [x] Reuse one mathematical representation of generic rarefaction orbits in both global and state-space views.
- [x] Project rarefaction orbits from `C` to `(u,v)` rather than reintegrating them.
- [x] Preserve the spectral slow/fast classification as `R_s` and `R_f` segments.
- [x] Test projected tangency to the selected characteristic eigendirection.

### v0.7.0-dev.11 — State-space and notation polish
- [x] Preserve a single rarefaction orbit through `E` while changing slow/fast segment classification.
- [x] Refine coincidence crossings numerically and share the event point between adjacent segments.
- [x] Enforce a square 1:1 `(u,v)` plotting region and distinguish slow/fast by line style as well as color.
- [x] Introduce reusable mathematical-label/block UI primitives.
- [x] Synchronize Help with canonical `C`/`E` notation and current general-flux derivations.

- [x] Real mathematical rendering via KaTeX and final state view polishing (dev.12).

### v0.7.0-dev.13 — Scientific traceability
- [x] Map canonical definitions to implementation, tests, geometry and UI.
- [x] Protect math/geometry dependency boundaries with executable architecture tests.
- [x] Audit numerical constants/integrators and renderer-side scientific work.
- [x] Record remaining Foundation work explicitly before Hugoniot.

### Foundation completion sequence
- [x] dev.14 — numerical policy and integration ownership.
- [x] dev.15 — geometry/renderer boundary, including sonic meshes and finite separatrices.
- [x] dev.16 — reproducible experiment serialization/import.
- [x] dev.17 — final scientific UI/Foundation audit.
- [x] dev.18 — canonical mathematics closure and traceability refresh.
- [x] dev.19 — adaptive numerics with error control, events and convergence tests.
- [x] dev.20 — synchronized three-space solution framework `W <-> U <-> X`.
- [x] dev.21 — final Foundation Verification with explicit PASS/DEFERRED/FAIL audit.
- [x] dev.22 — state fibres and characteristic lifts, including the full reciprocal jump-coordinate transition.
- [ ] dev.23 — multi-space solution model as unions of validated wave segments; no general Riemann solver claim.
- [x] Hugoniot block subsequently implemented and formally closed in dev.24.19; see `HUGONIOT_VERIFICATION.md`.

## Foundation Completion — dev.15
- [x] Move finite-saddle separatrix integration out of `Scene.jsx`.
- [x] Move sonic-sheet sampling/clipping/triangulation to `geometry/`.
- [x] Add renderer-boundary regression guard.
- [x] dev.16: reproducible experiment schema and import/export.

### v0.7.0-dev.20 — Three-space solution framework
- [x] Make `W`, state space `U`, and physical space `X=(x,t)` executable views of shared mathematical data.
- [x] Build physical rarefaction fans from already-computed characteristic orbits; do not integrate a second physical-space ODE.
- [x] Require monotone characteristic speed before admitting a rarefaction orbit as a self-similar physical fan.
- [x] Add reverse selection from a physical ray to its wave-manifold coordinate.
- [x] Keep a general Riemann solver explicitly out of scope until Hugoniot/composite waves are validated.

## v0.7-dev.23 — State Fibre Visualization
Status: implemented; local user validation pending.

- Render `pi_-^{-1}(U*)` and `pi_+^{-1}(U*)` in the wave-manifold view from a state `U*` fixed in state space.
- Mark finite characteristic lifts and their slow/fast/coincidence classification.
- Keep fiber mathematics in `src/math/state/fibers.js`, sampling/display geometry in `src/geometry/state/fibreGeometry.js`, and Three.js restricted to rendering.
- This increment does not introduce Hugoniot loci or a Riemann solver.

### dev.24.21 — Numerical composite trace
Finite-chart leaf/sonic intersections and branch continuation are implemented in the mathematical layer. Reciprocal-chart continuation, exceptional sonic cases, geometry and rendering remain subsequent steps.


- [x] dev.24.22: projective continuation of composite traces through the reciprocal chart, without fake finite infinity points.
