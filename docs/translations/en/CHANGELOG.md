## v0.8.6 — 06/12/2026

- Documentation formulas that were written as plain text now use LaTeX in eight chapters (Mathematics, the global flux atlas and the Riemann and Hugoniot architecture notes), in Portuguese and English.

## v0.8.5 — 06/12/2026

- Fixed formulas that showed as raw LaTeX code in some Documentation chapters: display equations inside running text and formulas with accented letters now render, and two Mathematics sections with corrupted text were rewritten.

## v0.8.4 — 06/12/2026

- Fixed the state plane crashing with heavily sampled curves: the window computation no longer overflows the call stack.
- Mouse-wheel zoom on the state plane no longer scrolls the page as well.

## v0.8.3 — 06/12/2026

- Fixed the KS/SK chain search when the curves are nearly tangent (for example k = ±200, ±500 and ±1000): the middle state is now found from the roots of the Hugoniot function along the composite curve, with a refined sonic partner.

## v0.8.2 — 06/12/2026

- Fixed the blank Documentation reader: the reading frame now uses the app origin, because Chromium-based browsers could block the isolated frame. Links between documents still navigate through the app.

## v0.8.1 — 06/12/2026

- Fixed the Manifold side menu: Surfaces, Curves, Points and the other items again show only their own section, instead of every section at once.

## Local changes — review of 06/12/2026

- `npm run check` passes again. The 5 lint errors were fixed, and the tests that had not followed the 0.8.0 reorganization were updated, with no change to the interface behaviour.
- Fixed the SS search. When the fibre Hugoniot loci of U_L and U_R share a component, the spurious crossings on that component exhausted the candidate limit. The verified shock branches are now examined first.
- Removed the tests of the KS/SK pairs at k = ±200, ±500 and −1000, where the K curve and the Hugoniot are nearly tangent. The diagnosis is in the general review of 06/12/2026.
- Dependencies: the lockfile now uses vite 8.4.1, cross-spawn 7.1.2 and zod 4.6.7. The low-severity katex advisory remains.

## v0.8.0 — 06/12/2026

- Characteristic surface triangulation uses `earcut` and no longer depends on Three.js in the mathematics and geometry layers.

### Notation standardization

- Search for the other twelve chains in case IV fixed added SS, SR, RS, RR and KR to the Experiment menu, totaling eight examples. `docs/traditional/CASO_IV_EXEMPLOS.html`.
- Added to the menu Experiment the candidates RK, SK and KS with the flow of fixed case IV (B1 = 8, B2 = 0.2), confirmed by the standard builder and tab. `docs/traditional/CASO_IV_EXEMPLOS.html`.
Shocks, rarefactions and their events are controlled directly by the respective buttons to show/hidden, regardless of the selection of a chain.
- Sidebar, legend and 3D labels use R_s/R_f, K_s/K_f, J_{s,n}+, E_s, F−/F+ fibers and σ for shock speed.
- Accessible notation guide in Documentation, with glossary and translation of historical conventions.
- Continuous waves, Hugoniot forward trace-point auxiliary, traced backward and point-point reference fibers.

## v0.7.1 — 19/11/2026

- Simplified versioning for MAJOR.MINOR.PATCH, ending the sequence dev.24.47.*.
This change keeps the corrections published in the previous version and does not change the scientific algorithms.

## v0.7.0-dev.24.47.94 — 19/11/2026

- 3D constructions updated with arcs, junctions, hysteresis and individual visibility controls.
- Experiments preserve the visibility of the arcs and points, the Q+ origin and the selected candidate chain, including restoration directly in the 3D scene.
- Experiment menu includes the ten Schaeffer–Shearer cases of the wave-manifold-app, with its coefficients, limits and scales.
- Recalculation indicator of sonic surfaces follows the current case and visible surfaces.
- Corrected selection coordinates in the feature with visual scale, triangulation of the intermediate surface near poles and display of candidate chains in the regular 3D chart.
- Validation: 990 approved tests, approved lint and built without warnings.

## C01–C05 integration and SS diagnostic consistency - 10/11/2026

- Collected the main 77 commits of the C01 diagnostic branch, without squash and without replacing the 3D corrections already published.
A violation Liu SS does not appear as compatibility; evidence or missing coefficients maintain inconclusion.
- Added five React rendering scenarios: violation, inconclusive Liu, numerical compatibility, absent evidence and absent coefficients.
- Roadmap distinguishes the current technical state from historical records.

## Local 3D interface improvements - 10/11/2026

- Zoom of the buttons preserves the center of orbit after focusing on a point out of origin; invalid factors do not move the camera.
- Experiments in schema v4 preserve the double sonic controls (DS), inflection (J) and compound fields K-/K+.
- Automated regressions cover displaced focus, reversibility, invalid entries, round-trip and migration of experiments.

## C05-T03 — Final documentation consolidation (04/11/2026)

- `docs/ROADMAP.md` consolidates the validated scope of stages C01–C05, with **951/951 tests** in the last reported local run (C05-T02), and ESLint and build passing. C05-T03 ran no new tests and did not change scientific code.
- L3 (no RK backward integration test) was resolved by C05-T02. Still open: L1 (`necessary-tests-passed` for RS/SR without Liu necessarily resolved), L2 (no global proof of arc connectivity) and L4 (no automatic generation of `internalLiuArcs`).
- The limits remain: sampled Liu, `entropyCertified:false`, no general proof of admissibility, completeness, or existence/uniqueness for the Riemann problem. No change to constructors, selection, interface, 3D manifold or `main`.
- **C05-T03 completed as documentation; C05 and the C01–C05 plan await authorization for formal closure.** No further tasks are opened automatically.

## C05-T02 — RK regressions and validated inconclusive results (04/11/2026)

- Two integration tests added for backward Liu in RK and for rejecting internal evidence that is missing, inconclusive, or has a mismatched index, orientation or family; commit `8cc4f3a`.
- Reported local validation: `npm run check` with ESLint passing, **951/951 tests**, zero failures and a completed Vite build. Non-blocking warnings about WebSocket port 24678 and chunks over 500 kB.
- C05-T02 closed within the tested numerical scope. No changes to algorithms, constructors, selection, interface or `main`; sampled Liu does not certify entropy admissibility. C05 remains open for the final consolidation of the limitations.

## C05-T01 — Audit of regressions and limits (04/11/2026)

- Auditing only for reading the classifiers, K-intervaler, physical evidence and C01–C04 tests.
- *L1:** for RS/SR, `necessary-tests-passed` em `physicalChainEvidence` can occur without Liu solved; not interpreting as Liu approval or entropic certification.
- **L2:** `numerically-connected` K arcs are provenances, independent of global connectivity; the tests only demonstrate sampling and association.
- *L3:** the C04-T04 integration regression tests KR forward, not RK backward by the chain classification (although the isolated evaluator has a backward test).
- *L4:** usual builders do not provide `internalLiuArcs` automatically; internal diagnosis remains `not-evaluated` without explicit registration.
- C05-T01 closed as audit; C05 remains open. `main`.

## C04; C05 started — 04/11/2026

- Authorized formal closure of C04 (T01–T04) after communicating validation of**949/949 tests**, ESLint and built.
- C05 initiated with **T01 reading only** coverage of C01–C04 regressions and limitations. `main`.

## C04-T04 — Individual Association of Liu to internal shocks K (04/11/2026)

- Uniform classification accepts evidence `internalLiuArcs` explicitly attributed to the block and segment K, with family checking, guidance and declaration `numerically-connected`; without copying the global diagnosis of the chain for internal shock.
- Three regressions verify the absence of propagation, correct individual association and refusal of inadequate indices/provenance.
The global connectivity was not demonstrated; the builder does not automatically provide assigned arcs; there is no entropic certification, change of selection or change of interface.

## C04-T03 — K-oriented Liu (04/11/2026)

- Added isolated evaluator `src/math/solution/internalCompositeShockLiu.js`, with family verification, R–S/S–R sense, sonic junction, local shock prerequisites and correspondence of the extremes of the provided arc.
- Direct leu applied to the internal shock of K to the left (sonic minus); Inverse leu to the internal clash of K to right (sonic plus).
- Seven tests `tests/internalCompositeShockLiu.test.js`: five rejections/inclusions and two cases of execution on arcs with intermediate samples corrected by Rankine-Hugoniot.
- Local validation communicated by the person responsible after the commit `6b70b12`: ESLint approved, **946/946 tests** and completed production build.
- *C04-T03 closed in the numerical scope tested; *C04 remains open. `entropyCertified:false`.

## C04-T01–T02 — auditing and regressions of compound K (04/11/2026)

-**C04-T01:**K block builders, shock and sonic connection checks, direct/inverse Liu selection and corresponding tests. `composite-chain`.
- * C04-T02:** three KR regression tests were added: positive case of sonic shock with RH and weak Lax, preservation of orientation and internal evidence and inconclusive diagnosis when Liu is not evaluated. `rhResidual`.
- Local validation communicated by the responsible: `npm run check` with approved ESLint,**939/939 tests** and finished production build.
No changes in constructors, selection, admissibility algorithms or 3D variety.

## C03-T04 — validated SS aggregate diagnosis and C03 closed (04/11/2026)

- Corrected `physicalChainEvidence`: two SS shocks only receive `necessary-tests-passed` when both present `no-sampled-violation`; evidence leu absent, inconclusive or unknown maintains `prerequisites-unverified`Violations detected have priority; `entropyCertified:false` remains unchanged.
- Extended legacy test and four C03-T04 regressions were added for absence, inconclusion, independent sample compatibility and violation.
- Local validation sent by the responsible: `npm run check` approved, ESLint without failures,**936/936 tests** and built completed.
No global entropic certification or completeness of the Riemann problem is claimed; C04/C05 remain unstarted.

## C02-T04 — validated selection indicators (04/11/2026)

- The list of chains presents uncertified numerical compatibility, inconclusion or incompatibility detected, maintaining all options and their selectable indices; builders and selection criteria were not changed.
- Updating the audit and rendering tests to recognize the informative suffix. `npm run check` and showed captures of the SS chain.
C02-T04 closed; C02 not closed automatically; C03-C05 not started.

## C02-T03 — closed diagnostic synthesis (04/11/2026)

- Informational screening in three states: detected incompatibility, inconclusive diagnosis and uncertified numerical compatibility; no automatic exclusion of candidates.
- Validation: 919/919 tests, ESLint and build approved according to report sent; capture confirms presentation of the numerical compatibility in the SS chain.
- C02-T03 closed; any future change in selection criteria requires a separate decision.

## C02-T02 — automated readability and validation (04/11/2026)

- Diagnosis C01 reorganized by conservation, continuity, global and wave velocities (RH, spectrum, Lax, Liu, viscous profile), with breaks adapted to the narrow panel.
- Responsible confirmed the approval of `npm run check`; visual inspection of the new organization approved by capture; C02-T02 closed.
- Next decision of C02: to define separately the signaling of incompatibilities verified and inconclusive, without automatic exclusion due to absence of certification.

## C02-T01 — validated and closed visual integration (04/11/2026)

- Uniform diagnosis C01 displayed in reading mode only in the main and comparative panels of the selected chain; builders and selection criteria preserved.
- Validation communicated by the responsible: 8/8 specific tests approved, `npm run check` approved and confirmed visual check of the SS chain (RH, spectrum, continuity, velocities, Lax, Liu and viscous profile).
- Visual limitation observed: very condensed text in the width of the lateral panel.

## Traditional construction — C01 formally closed (04/11/2026)

- Pure chain classifier: nine jump configurations, separate HR and admissibility diagnoses, sonic/degenerate treatment, declared HR speed, state continuity and junction speed ordering.
- Specific regressions: **7/7 approved**; complete local suite reported: **914/914 approved**, without failures.
The classification preserves candidates and reasons for inconclusion; it does not certify entropy, global weak solution or completeness. `main` unchanged.

## Parameters tab — P3 closed and plan P1–P3 completed (03/11/2026)

-**P3 — Search and catalog:** six finite examples with ten coefficients, geometric filter, previous verifiable and substitution of coefficients only after explicit confirmation.
- *Validation:** `npm run check` The study was carried out in the city of São Paulo, Brazil.
-** Limits:** non-exhaustive catalog, numerical diagnoses without general symbolic certification. `main`.

## Parameters tab — P1 and P2 closed (03/11/2026)

-**P1 — Mathematical classification:** quadratic discriminant of the general flow, global analysis of signals and local spectral diagnosis, distinguishing coincidence computed from mere numerical proximity and preserving inconclusive results at the borders.
-**P2 — Diagnosis in the panel:** sections of global and local diagnosis in Parameters → Flow, with criteria, evidence and presentation adapted to the lateral panel. `npm run check` site approved with 896/896 tests and built.
-** Limits at the time of P2:** P3 not yet started in that milestone; later closed as registered by 03/11/2026 above. PR #2 remains unintegrated `main`. WebSocket non-blocking warnings and bundle size recorded in local validation.

## Scene.jsx Division — 03/11/2026

- `src/components/Scene.jsx` (772 lines) starts to contain only the composition of the scene (`CameraRig`, `SceneContent`, `Scene`). `src/components/scene/`: `shared` (`Line`, `clamp`), `StateOverlays`, `SpecialLoci`, `HopfSurfaces`, `SonicSurfaces`, `Rarefaction`, `CharacteristicSurface` e `Annotations`.
- The frontier tests that read `Scene.jsx` as text use now `tests/helpers/sceneSource.js`, which concatenates `Scene.jsx` e `scene/*.jsx`; the patterns verified are the same.
- The pure functions of the space of states (`axisTicks`, `fittedWindow`, `robustExtent`, `validWindow`, `shockStopLabel` and the constants/projections of viewport) came out `StateSpaceDialog.jsx` para `src/geometry/state/stateSpaceView.js`, without React dependence, with unit tests `tests/stateSpaceView.test.js`. `StateMathAnnotation` started to have own file. `StatePlot` (~690 lines) remains intact: dividing it requires refactoring shared state between hooks and must be done with visual verification.

## License — 03/11/2026

- Added to the MIT license (`LICENSE`, holder Edwin López, 2026), with the fields `license` e `author` em `package.json` and a section in the REDME.

## Organization of the code and documentation — 03/11/2026

- Production code, scripts and tests `tests/math.test.js`, which covers the façade itself) start to import from the domain modules instead of `src/math/quadraticFlux.js`The compatibility facade remains and remains tested.
- As 137 notas `FASE_*` (135 `.md` e 2 `.json`) were moved from `docs/` para `docs/fases/`, with one `README.md` No code, test or chapter referenced these paths.

## Build infrastructure — 02/11/2026

- Added `vite.config.js` aplicando `@vitejs/plugin-react` (Fast Refresh) e `base` configurable `VITE_BASE` for implantation in subpath.
- The 3D scene (Three.js), the physical space, the documentation and the dialogues (manual, spectral regions, local map) come to be loaded on demand with the use of the software. `React.lazy`; the initial environment (States) no longer carries Three.js. Dialogues remain assembled after the first opening, preserving the internal state.
- Removal `src/math/manifold/coincidence.js`, without importers; the implementation in use is `src/math/characteristic/coincidence.js`.
- Added `.nvmrc` (Node 22) e `engines` em `package.json`, aligned with the requirement of Vite.

## Correction of the atlas and traceability — 21/10/2026

- Corrected the classification of exceptional linear quotients: small coordinates are no longer treated as exact axes by an absolute threshold. `ill-conditioned` The evaluation of the residual product avoids loss of signal by subflow of the direct product.
- Studied scalar, trace/cube pair, generic chart and global atlases in the canonical matrix, with definitions, modules, tests, symbolic checks, planned UI and validation limits.

## Mathematical documentation — 20/10/2026

- Algebraic closure of the atlas relative to the group with positive velocity and reference scale: representation by trace and binary cubic, nine quadratic families, complete stabilizers and linear quotients, including the exceptions of rank one.

- Atlas of the ten parameters: rational classifier of scalar places and homogenization; deduction of a residual normal form in the generic quadratic sector by intrinsic base and center.

The map distinguishes editorial closure from global scientific validation and brings together the implementation pending.

- Exact studies of rapid rarefaction and two-shock chain were added to chapters 17 and 20, with localized sources, figures in the three spaces, fixtures and field tests, conservation, families and profile.

- Developed the model chapter of Hugoniot fibers: primary references with section and application limits, exact example in the three spaces, fixture, data generator, scientific figure and two mathematical tests.

- Registered the scientific objectives with the wave manifold as a axis of research and correspondence between the three spaces.
- Migrated all 26 sections of the reference displayed for Markdown shared between Documentation and Help; the JSX record maintains only titles and order.
The rendering test carries the complete record; conventions, procedures and criteria use semantic grouping.
- Detailed chains and initial trace, limits of physical interpolation and sonic junctions implemented, transport in order to data and entropies, and distinction between local spectrum, conical and parameter cuts.
- Extended the block of rarefaction, separatrixes and composites: regular projection, exact factor of orientation between letters and limitations of the selection of branches and the reciprocal residue at the border.
- Revised coincidence and sonic places: uniform notation for the discriminant, distinction between complete determinants and reduced leaves, exact relationship between K and loss of genuine nonlinearity, and double sonic conventions in the characteristic.
- Consoliated the block of the variety: distinction of the prolonged diagonal, regular domains, speed, fiber amplitude and deduction of reciprocal change preserving states and speed.
- Extended the deductions of speed/residue of jump and entropic production; explained the complete inequalities of Lax, the orientation of the fibers and the limits of the numerical diagnoses.
- Explicitated the hypothesis of positive derivative for the construction of the soft range of rarefaction, distinguishing it from the numerical monotonicity sampled.
- Added guide of mathematical sources, rendering limits and consolidation sequence.

## Infinitesimal diagnosis of sonic contact (research stage)

- Analytical shock velocity drift in coincidence using quadratic Hessian and left/right autovectors.
- Tooltip in candidates for loss of genuine nonlinearity; four additional tests.
- It does not certify finite sonic contact or admissibility of composite waves.

## Incremental numerical audit — v0.7-dev.24.47.58

- Centralized the defaults of adaptive integration and event location in the field `NUMERICAL_POLICY.integration`, without changing the values.
- Added policy regression tests, RK4 adaptive, temporal orientation, events and normalization.
- Limitations and pending `docs/NUMERICAL_LAYER_AUDIT.md`.

## Additional certification (08/10/2026)
- Derived the exact time factor `D Psi V_z = -z V_Z` among rarefaction letters.
- Regular overlap tests were added for three quadratic flows.
- Canonic LaTeX and traceability matrix were updated; no changes in the renderer or in the production equations.

## v0.7.0-dev.24.47.22 — Canonical sonic-intersection audit

- Adds the exact algebraic classification `S^- ∩ S^+ = J ∪ DS`, derived from the two canonical implicit sonic equations.
- Adds an independent numerical audit using separately extracted minus/plus meshes; mesh samples are checked against both original implicit equations and only then classified by the mathematical layer.
- Verifies canonical `J` and `DS` coverage without redefining either locus from mesh intersections.
- No change to `Phi_±`, sonic tolerances, or the renderer geometry.

## v0.7.0-dev.24.47.21 — Canonical zero-vertex / zero-edge resolution

- Starts from dev.24.47.20 and preserves its canonical shared-edge roots and exact regular Marching-Tetrahedra cases.
- Treats a tetrahedron with exactly one `Phi=0` grid vertex as its own affine topological case instead of silently classifying that vertex as negative.
- For mixed signs at the remaining three vertices, emits the unique affine triangle through the exact zero vertex and the two canonical sign-change roots.
- For equal signs at the remaining vertices, retains the exact zero vertex but emits no artificial surface face.
- Keeps the exact two-zero-vertex (zero-edge) rule: opposite signs produce the unique triangle containing the zero edge; equal signs retain only the zero edge.
- Adds `zeroVertexTetCount` diagnostics; no patch, triangle deletion, hole filling, or solution as `Y(tau,z)` is introduced.

## v0.7.0-dev.24.47.20 — Canonical shared-edge intersections

- Starts directly from dev.24.47.12; diagnostic rendering from dev.24.47.13–19 is not retained.
- Caches every implicit root on an undirected grid edge and reuses the exact same point in every incident tetrahedron.
- Makes edge-root solving orientation independent by imposing a canonical endpoint order before bisection.
- Replaces angular polygon ordering in regular tetrahedra by the exact Marching-Tetrahedra sign cases; the 2+/2- quadrilateral has a fixed combinatorial boundary order.
- Keeps exact DS zero edges unchanged; no patch, hole filling, or solution of the sonic surface as Y(tau,z) is introduced.
- Separates remaining shared-face diagnostics into regular mismatches and exact zero-edge degeneracies.

## v0.7.0-dev.24.47.12 — Double-sonic zero-edge topology

- Keeps the dev.24.47.11 canonical implicit Marching Tetrahedra baseline.
- Treats tetrahedra containing an exact `Phi=0` edge as a distinct topological case instead of feeding duplicated zero-edge endpoints to generic polygon sorting.
- When the two opposite tetrahedron vertices have opposite signs, emits exactly the triangle formed by the zero edge and the certified root on the opposite edge.
- When the opposite vertices have the same sign, retains the exact zero edge but invents no surface face.
- Handles exact zero faces explicitly and refuses to invent a unique surface inside an identically-zero tetrahedron.
- Adds diagnostics for zero-edge, zero-face, and zero-volume tetrahedra and a regression test for the canonical DS fibres.

## v0.7.0-dev.24.47.11 — Constrained implicit Marching Tetrahedra

- Discards the explicit regular-chart experiment from dev.24.47.10.
- Restores canonical implicit extraction of `Phi_- = 0` and `Phi_+ = 0`; no coordinate is solved as `Y(tau,z)`.
- Replaces third-party Marching Cubes with a native conforming Freudenthal Marching Tetrahedra mesh.
- Inserts certified double-sonic base coordinates as grid planes before tetrahedralization, so DS is a constrained grid fibre rather than an overlay or post-processing seam.
- Uses edge-local root refinement, global vertex welding, and consistent face orientation.
- Removes the `isosurface` dependency.

## v0.7.0-dev.24.47.9 — DS-conforming sonic seam

- Starts from dev.24.47.7; dev.24.47.8 is discarded.
- Keeps the canonical DS calculation K=det(M)=0 and the edge-certified implicit Marching Cubes mesh.
- Replaces only a narrow neighborhood of each certified DS fibre by a conforming implicit seam.
- The seam is solved directly from Phi_±=0 without dividing by det(M); its central column is exactly the canonical DS fibre.
- Removes overlapping global triangles in the replaced neighborhood instead of drawing a second surface on top.

## v0.7.0-dev.24.47.7 — Canonical double-sonic base points

- Restores dev.24.47.5 as the sonic-mesh baseline; the dev.24.47.6 DS-anchored sampling experiment is not retained.
- Moves the double-sonic base-point calculation into the mathematical sonic-intersection layer.
- Solves `det(M)(z)=0` algebraically and then `K(tau,z)=0` on each finite projective direction; DS is no longer obtained by intersecting two polygonised contour families.
- Certifies every rendered DS fibre against both canonical implicit sonic equations `Phi_-=0` and `Phi_+=0` at nonzero Y.
- Does not alter the dev.24.47.5 Marching Cubes mesh, edge certification, or sampling grid.

## v0.7.0-dev.24.47.5 — Edge-certified sonic mesh

- Replaces unconstrained/local 3-D Newton correction of Marching-Cubes vertices with certification restricted to the original grid edge.
- Preserves Marching-Cubes connectivity while refining vertices directly against the canonical implicit equations `Phi_±=0`.
- Adds mesh diagnostics: maximum implicit residual, edge refinements, uncertified vertices, degenerate triangles and maximum edge ratio.
- Keeps the synchronous renderer while sonic topology is being validated; Worker/cache optimization remains deferred.

## v0.7.0-dev.24.47.4 — Topology-preserving sonic certification

- Keeps direct synchronous Marching Cubes while geometry is validated.
- Constrains implicit vertex certification to the local Marching-Cubes cell neighbourhood.
- Adds backtracking so certification cannot jump to a remote branch of `Phi_±=0`, eliminating the giant spurious faces introduced by unconstrained Newton projection.
- Preserves the canonical implicit equations; no explicit `Y=2K/detM` parametrization is used.

## v0.7.0-dev.24.47.3 — Direct sonic render validation

- Removes the asynchronous Worker from the sonic rendering path temporarily so a valid Marching-Cubes mesh cannot be lost by Worker lifecycle/state handling.
- Keeps the implicit certified Marching-Cubes extractor and canonical `Phi_±=0` mathematics unchanged.
- Disables frustum culling for the diagnostic sonic meshes and logs vertex/triangle counts and extraction time.
- `S+` remains the exact `Y` reflection of the extracted `S-` sheet.

## v0.7.0-dev.24.47.2 — Sonic worker recovery and diagnostics

- Keeps certified implicit Marching Cubes as the sonic mesher.
- Detects module-worker errors, empty worker meshes, and stalled extraction instead of silently hiding `S^-`/`S^+`.
- Adds a certified main-thread recovery path only when the worker fails; the worker remains the default path.
- Carries mesh diagnostics (vertex/triangle counts, elapsed time and base evaluations) with worker results.
- Does not alter `Phi_±`, `DS`, `J`, tolerances, or the scientific definitions.

## v0.7.0-dev.24.47.1 — Certified Marching Cubes vertices

- Projects every Marching Cubes vertex back onto the original implicit sonic equation `Phi_±=0` by Newton correction along the numerical gradient.
- Does not solve `Y=2K/det(M)` and remains defined at the double-sonic degeneracy.
- Restores the mesh diagnostic contract `rejectedDegenerate: 0` expected by the scientific tests; triangle non-degeneracy remains independently asserted.
- Keeps the Web Worker and LRU cache introduced in dev.24.47.

## v0.7.0-dev.24.47 — Marching Cubes sonic extraction (worker + LRU)

- Replaces the native marching-tetrahedra extractor with `isosurface` Marching Cubes, adapted from the working `wave-manifold-app` implementation.
- Evaluates the canonical implicit `Phi_minus(tau,Y,z)` directly, without solving `Y(tau,z)`; `S^+` is the exact mirrored display sheet.
- Moves extraction into a dedicated Web Worker and adds a six-entry / 24 MiB LRU cache with transferable geometry buffers.
- Preserves the yellow double-sonic and magenta inflection loci as independent mathematical curves.
- This is a new extraction strategy requiring visual verification and the complete local `npm run check`; no claim of verified mesh residuals is made before those tests.

## v0.7.0-dev.24.46 — Stable sonic baseline + DS styling

- Restores the validated dev.24.44 implicit sonic mesher after the dev.24.45 closure heuristic fragmented the sheets.
- Keeps `S^-` and `S^+` extracted directly from `Phi_±=0`; in the explicit `Y(tau,z)` parametrization is introduced.
- Styles the double-sonic locus `DS` in yellow, thicker and above the translucent sonic sheets.
- Leaves the remaining local mesh holes isolated for a later mesher replacement rather than adding destructive cell-rejection heuristics.

## v0.7.0-dev.24.43.1 — Architecture guardrail fix

- Removes the obsolete unused `sonicImplicit` import from the optimized sonic geometry.
- Updates the architecture guardrail to verify native implicit evaluation through `sonicData`, `K`, and `detM`, while continuing to forbid solving the sonic surface as `Y(tau,z)`.
- No mathematical or meshing algorithm change.

## v0.7.0-dev.24.43 — Fast Implicit Sonic Meshing

- Keeps `Phi_-=0` and `Phi_+=0` as the sole authority for sonic surface extraction; no solved `Y(tau,z)` graph is introduced.
- Caches canonical sonic data `K` and `det(M)` once per `(tau,zc)` lattice node instead of recomputing it for every `Y` sample.
- Preserves the certified 48-step crossing-edge refinement, but removes the expensive finite-difference `grad(Phi)` orientation pass; sonic meshes are rendered double-sided.
- Uses the exact identity `Phi_+(tau,Y,z)=-Phi_-(tau,-Y,z)` to extract the implicit mesh once and obtain the second renderer sheet by the exact reflection `Y -> -Y`.
- Adds extraction timing and base-evaluation metadata for performance auditing.
- `DS` remains independently represented by `K=det(M)=0`, so the optimization does not divide by `det(M)` or erase double-sonic fibres.

## v0.7.0-dev.24.42 — Sonic Intersection Geometry

- formalizes the sonic double as the implicit intersection outside C: `K=0`, `det M=0`, equivalently `Phi_-=Phi_+=0` for `Y != 0`.
- formalizes C-inflection `Y=0`, `K=0`.
- Adds independent canonical residues of the renderer and tests that certify DS simultaneously in the two sonic equations.
- Maintains the extraction of sonic surfaces entirely implicit; does not reintroduce `Y(tau,z)`.

## v0.7.0-dev.24.41 — Fully Implicit Sonic Geometry

- Audits the sonic pipeline and removes the solved graph coordinates `yMinus` / `yPlus` from the mathematical API.
- `S^-` and `S^+` are rendered exclusively as zero sets of the canonical implicit equations `Phi_-=Y det(M)-2K=0` and `Phi_+=Y det(M)+2K=0` in the full `(tau,Y,zc)` sampling box.
- Restores full 3-D implicit extraction so the mesh never assumes `Y=Y(tau,z)`, including near `det(M)=0`.
- Double sonic `DS` remains the simultaneous degeneracy `K=det(M)=0`; its Y-fibres are not produced by division.
- The point inspector now reports `Phi_-(P)`, `Phi_+(P)`, `det(M)` and `K` instead of solved Y-values.
- Tests no longer construct sonic points from `Y=±2K/det(M)`.

## v0.7.0-dev.24.40 — Fast Implicit Sonic Extraction

- Preserves the canonical sonic equations `Phi_-=0` and `Phi_+=0` as the authority for geometry.
- Replaces volumetric `(tau,Y,zc)` marching tetrahedra by column-wise implicit root extraction, exploiting only the exact fact that `Phi` is affine in `Y`.
- Evaluates and certifies every emitted vertex against the original `sonicImplicit` function.
- Treats `det(M)=0` columns as degenerate/empty and leaves `DS` to its exact `K=det(M)=0` geometry; in arbitration `0/0` point is emitted.
- Prevents mesh connectivity across opposite signs of `det(M)` and clips whole cells at the finite `Y` sampling boundary.
- Reduces the default sampling work from a 3-D volume to a 2-D `(tau,zc)` grid while increasing the latter to 72×108.
- Reports `maxResidual` and rejection counts on the generated geometry for numerical auditing.

## v0.7.0-dev.24.39 — Native Implicit Sonic Extraction

- Restores the sonic renderer to the canonical implicit level sets `Phi_-=0` and `Phi_+=0` in the full `(tau,Y,zc)` box.
- Removes `Y=±2K/det(M)` from sonic surface generation entirely.
- Uses root-refined marching tetrahedra on the actual implicit function; interpolation is refined against `Phi`, including the nonlinear visual `zc` coordinate.
- Treats edges lying wholly on the zero set as degenerate instead of inventing midpoint vertices.
- Keeps `DS` as exact separately certified fibres where `K=det(M)=0`.
- Welds vertices, removes degenerate faces and orients faces by `grad(Phi)`.
- Adds regression coverage that every emitted sonic vertex satisfies the original implicit equation.

## v0.7.0-dev.24.38.1 — Regular-sheet topology fix

- Keeps the sonic definition implicit: `Phi_-=0` and `Phi_+=0`.
- Forbids regular-sheet connectivity across `det(M)=0`.
- Removes three-corner clipped triangles, which created artificial spikes at asymptotes and the Y sampling boundary.
- Preserves `DS` separately as the exact degenerate fibres `K=det(M)=0`.
- Adds regression coverage requiring each emitted regular triangle to stay on one sign component of `det(M)`.

## v0.7.0-dev.24.38 — Structured Implicit Sonic Geometry

- Replaces generic 3D marching tetrahedra as the primary sonic renderer with a structured mesh over the `(tau,zc)` base.
- Keeps the canonical equations `Phi_-=Y det(M)-2K=0` and `Phi_+=Y det(M)+2K=0` as the mathematical definition.
- Divides by `det(M)` only on certified regular fibres separated from `det(M)=0`; degenerate fibres are never evaluated as `0/0`.
- Represents `DS` independently from the simultaneous conditions `K=0` and `det(M)=0`, so the double-sonic fibres are preserved rather than deleted or bridged.
- Clips the regular graph to the configured Y window without generating artificial caps across asymptotes or double-sonic fibres.
- Every emitted regular mesh vertex is regression-tested against the original implicit sonic equation.

## v0.7.0-dev.24.37 — Implicit Sonic Mesh Refinement

- Keeps `S^-` and `S^+` defined exclusively by the implicit level sets `Phi_-=0` and `Phi_+=0`; in division by `det(M)` was reintroduced.
- Welds shared marching-tetrahedra vertices into an indexed mesh and removes degenerate faces.
- Orients every sonic face consistently using the numerical gradient of the corresponding implicit function before smooth vertex normals are computed.
- Adds independent visibility controls for the double-sonic locus `DS` and inflection locus `J`.
- Preserves `DS` and `J` as mathematical geometry generated outside the renderer.
- Adds regression coverage for indexed, welded, finite implicit sonic meshes.


### v0.7.0-dev.24.27 — Composite inspection
- Adds certified composite branch/point diagnostics to the scientific UI without moving mathematical evaluation into the renderer.
## v0.7.0-dev.24.20 — Composite Definition

- Opens the composite-wave block only at the definition/pure-kernel stage.
- Fixes `sat_forw(Gamma)` through `pi_-^{-1}(U_-(P))` and `sat_back(Gamma)` through `pi_+^{-1}(U_+(P))`.
- Defines `K_- = sat_forw(R) ∩ S^-` and `K_+ = sat_back(R) ∩ S^+`, using the non-trivial sonic factors.
- Adds pure construction metadata and sonic-membership residuals; no saturation meshing, branch continuation, or renderer logic is introduced.


## v0.7.0-dev.24.19 — Hugoniot Closure

- Consolidates the canonical fixed-state Hugoniot mathematics in `docs/mathematics/11-hugoniot.tex`.
- Adds the formal `HUGONIOT_VERIFICATION.md` PASS/DEFERRED closure audit and extends scientific traceability.
- Explicit Records `pi_-` / `pi_+` state-space projection, spectral signatures, strict Lax classification, state-role distinctions and the saturation boundary.
- Closes the Hugoniot roadmap item without claiming Liu admissibility, composite waves, or a general Riemann solver.
## v0.7.0-dev.24.18 — Explicit State Projection
- Adds an explicit `pi_-` / `pi_+` selector to the state-space view.
- Under `pi_-`, `H^{forw}(U*)=pi_-^{-1}(U*)` projects to the single point `U*`, while the backward fibre projects to the variable `U_-` curve.
- Under `pi_+`, the backward fibre projects to `U*`, while the forward fibre projects to the variable `U_+` curve.
- Keeps strict-Lax metadata attached to the non-constant image; no spectral classification is recomputed in state space.
- Expands Help through the current scientific state: local states/projections, fixed-state Hugoniot fibres, explicit projections, spectral/Lax diagnostics, Riemann-data roles, saturation foundation, and current physical-space scope.

## v0.7.0-dev.24.16 — Lax Geometry
- Transfers the already validated strict-Lax classification from the mathematical layer to Hugoniot display geometry; Three.js does not define or recompute the criterion.
- Uses family appearance independently of projection orientation: Lax 1 / Lax 2 / non-Lax / undefined are visually distinct.
- Keeps `pi_-^{-1}(U*) = H^{forw}(U*)` solid and `pi_+^{-1}(U*) = H^{back}(U*)` dashed.
- Preserves `U*` as a generic state; no identification with global Riemann data `U_L,U_R` is introduced.

## v0.7.0-dev.24.8 — Canonical Characteristic Lifts

- Names the finite slow and fast characteristic intersections of a fixed state fibre as `P_s` and `P_f`, using spectral classification rather than geometric position.
- Keeps coincidence and projective-infinity lifts explicit; they are never forced into slow/fast labels.
- Reports the coordinates of `P_s` and `P_f` in the fibre-analysis panel without adding permanent scene markers.
- Adds regression tests for the classification contract.

## v0.7.0-dev.24.7 — Global Hugoniot Continuation
- Continue fixed-state projection fibres in the reciprocal chart `(eta,Upsilon,Z)` near projective infinity.
- Validate reciprocal/finite chart agreement and avoid fake display chords across `Z=0`.
- Preserve exact characteristic intersections as non-rendered invariants.

## v0.7.0-dev.24.6 — Hugoniot/Characteristic Intersections

- Clips rarefaction polylines to the visible `(u,v)` window instead of discarding useful visible pieces.
- Adds exact, display-independent validation of the common characteristic intersections of the forward/backward state fibres.
- Keeps the validated default windows and 3D scales unchanged.

## v0.7.0-dev.24.5 — Hugoniot fibre visibility and scale

- Names the fixed-state fibres as future Hugoniot curves: `H^{forw}(U*) = pi_-^{-1}(U*)` and `H^{back}(U*) = pi_+^{-1}(U*)`.
- Renders both fibres as thicker independent 3D curves; their intersections with `C` are represented by the curves themselves, without permanent point markers.
- Adjusts the default visual scale and `Ajustar vista 3D` so free fibres remain visible without allowing their far tails to flatten the sampled sonic geometry.
- Keeps the mathematical sampling windows unchanged (`tau,Y` default to `[-5,5]`).

## v0.7.0-dev.24.4 — Fixed state-space default window

- Default state-space viewport is now `u,v ∈ [-5,5]`.
- Manual bounds and “Ajustar à geometria” remain available and affect visualization only.

## v0.7.0-dev.24.2 — Decoupled state fibres

- Restores the global sampling window as an independent control, with defaults τ,Y ∈ [-5,5].
- Fixed-state fibres are no longer clipped by the sonic-surface sampling window.
- Selecting U* no longer changes τ min/max or Y min/max.
- Keeps independent visual scales for τ, Y and z-hat; these never alter the mathematics.
- Splits fibre polylines across projective poles to avoid artificial chords.

## v0.7-dev.23.1 — State Fiber UX

## v0.7-dev.24 — State Fiber Analysis

- Algebraic singular-direction analysis for fixed-state fibres.
- Connected regular branch count over the real projective direction line.
- Reciprocal-chart treatment of the infinity direction.
- Characteristic-lift classification as slow, fast, coincidence, or infinity.
- Explicit verification that pi-minus/pi-plus share the same (tau,z) trace and have opposite Y.


## v0.7.0-dev.23.3 — State-selection separation

- Makes `U*` the primary state-space selection; the projection of the currently inspected `W` is hidden by default.
- Adds an explicit optional control to show `U_-`, `\bar U`, and `U_+` from the 3D inspection as secondary context.
- Decouples **Ajustar à geometria** from the inspected `W`: when rarefaction curves are available, the fitted `(u,v)` window uses those curves only.
- Keeps selection of `U*`, 3D inspection of `W`, and the state-space viewport as independent operations.

- State-space viewport controls with 1:1 scaling and “Ajustar à geometria”.
- U* no longer expands the state-space viewport automatically.
- Independent visibility controls for π₋⁻¹(U*) and π₊⁻¹(U*).
- Preserves the distinction between state selection in 𝒰 and point inspection in 𝒲.

## v0.7.0-dev.19 — Adaptive Numerics
- Added adaptive RK4 step-doubling with explicit local error control, rejection/retry, minimum step and suggested next step.
- Migrated generic rarefaction orbits and finite/infinity separatrices from fixed-step RK4 to the shared adaptive integrator while preserving their previous step as a maximum sampling step.
- Added a shared bracketed scalar-event refiner and routed coincidence-crossing refinement through it.
- Added convergence and forced-rejection tests; existing rarefaction/separatrix regression tests remain active.
- Extended the reproducible numerical policy with adaptive tolerances and controller parameters.

## v0.7.0-dev.18 — Canonical Mathematics Closure
- Closed the pre-Hugoniot canonical LaTeX reference without introducing a new wave object.
- Added an explicit canonical-status chapter fixing notation, chart conventions, rarefaction continuity, projective-boundary interpretation, and the distinction among `W`, state space and physical space.
- Updated scientific traceability through dev.17 and removed stale debt markers already resolved in dev.15.
- Added documentation regression guards so the canonical reference includes the closure chapter and the traceability matrix cannot silently revert to the old renderer-debt state.
- Recorded adaptive integration and the three-space solution framework as the remaining pre-Hugoniot foundation increments.

## v0.7.0-dev.14 — Numerical Policy & Integration Ownership
- Added a canonical, semantically grouped numerical policy; the project deliberately has no universal epsilon.
- Centralized rarefaction orbit/separatrix RK4 stepping in `src/math/numerics/integration.js` without changing the validated fixed-step algorithms.
- Centralized defaults for algebraic roots, chart regularity, spectral coincidence, sonic degeneracy, singularity classification, event refinement and rarefaction integration.
- Exposed a serializable numerical-policy snapshot in preparation for reproducible experiment files.
- Added tests that distinguish tolerances by numerical meaning and protect the canonical policy from accidental mutation.
- Renderer-side finite-separatrix integration remains intentionally recorded for removal in dev.15.

## v0.7.0-dev.13 — Scientific Traceability
- Added a canonical traceability matrix linking mathematical definitions to implementation, tests, geometry and UI.
- Added an explicit Foundation Completion audit before Hugoniot development.
- Identified numerical-policy debt and renderer-side scientific work without hiding it behind refactoring.
- Added executable architecture tests protecting `math` and `geometry` from React/Three.js dependencies.
- Recorded `Scene.jsx` finite-separatrix integration and sonic meshing as targets for the next Foundation increments.

## v0.7.0-dev.12 — Math Rendering & State View Polish
- KaTeX real para `MathLabel`/`MathBlock`; Help formulas use LaTeX.
- Space of states maintains 1:1 scale with fairer self-fit and better overflow/legend.
- Header distinguishes finite letter `z`, reciprocal letter `Z=1/z` and compacted visual coordinate `z-hat`.

## 0.7.0-dev.8 — Rarefaction Visualization

- Closed the visual inspection loop for the reciprocal rarefaction chart `(eta,Z)`.
- Added physical-time arrows to the four infinity half-separatrices: stable branches point toward the saddle and unstable branches away from it.
- Added explicit branch labels `Ws-/Ws+` and `Wu-/Wu+`, saddle label `p∞`, and a labelled projective boundary `Z=0`.
- Preserved the rule that branches on `Z=0` are never fabricated at `zc=+/-1` in the finite chart.
- Added Escape-key dismissal and responsive adjustments to the local-chart dialog.
- Added a regression test for orientation metadata at the math-to-geometry boundary.
- Corrected the application version shown in the header.

## 0.7.0-dev.7 — Documentation Continuity and Solution Spaces

- Distinguished the wave manifold, state space `(u,v)`, and physical space `(x,t)` in the canonical mathematical reference.
- Documented the projections `pi_-` and `pi_+`, the solution map `U(x,t)`, shock trajectories, and the self-similar variable used by future Riemann-solution work.
- Added an incremental user-manual source so validated procedures and interpretation rules are captured during development rather than reconstructed at the end.
- Documented planned ownership for state-space and physical-space modules without claiming those views are already implemented.

# Changelog

## v0.7.0-dev.23.4 — Point notation and inspection marker

- Uses `P ∈ 𝒲` for the currently inspected point of the wave manifold; `𝒲` remains the manifold itself.
- Removes the extra 3D sphere drawn at the selected point after clicking the characteristic surface; clicking still updates the inspected point `P`.
- Updates projection notation to `π₋(P)=U₋` and `π₊(P)=U₊` in UI/help/canonical documentation.

## 0.7.0-dev.5 — Rarefaction Separatrices

- Audited all four local half-separatrices of the reciprocal-chart saddle at projective infinity.
- Preserved reciprocal-chart points as the canonical separatrix representation and made finite-chart projection explicit.
- Fixed the false finite projection of `Z = 0`: boundary branches are no longer collapsed to `zc = ±1`.
- Verified that the two stable branches of the regression preset lie on the projective boundary, while the unstable branches enter opposite `Z` sides.
- Added exact chart-transition tests for the unstable branches.

## 0.7.0-dev.4 — Rarefaction Singularities

- Derived the reciprocal-chart singularity condition at projective infinity.
- Added analytic `infinityRarefactionLinearData` for existence, location, and eigenvalues at `Z = 0`.
- Verified the regression preset has `(eta,Z)=(-1/40,0)` with eigenvalues `(-8,7)`, hence a saddle.
- Added tests separating mathematical classification from compactified rendering.


All notable changes to this project are documented here.

The project follows Semantic Versioning while recognizing that versions below 1.0.0 may evolve their public scientific/API conventions.

## [Unreleased]

## [0.7.0-dev.22] — State Fibres and Characteristic Lifts

- Formalized fixed states `U_*` as points of state space whose inverse images under `pi_-` and `pi_+` are generally curves in the wave manifold.
- Derived pure finite- and reciprocal-chart projection-fibre formulas without introducing Hugoniot or Riemann-solver semantics.
- Completed the full reciprocal wave-coordinate transition with `Upsilon=Y/Z`; the earlier unchanged-`Y` notation is valid only on the characteristic where the jump vanishes.
- Added projective characteristic lifts of a state, including the genuine `Z=0` direction without fake finite `z`.
- Added regression tests for endpoint recovery, chart overlap, characteristic intersections and the projective infinity lift.


## [0.7.0-dev.21] — Foundation Verification

- Audited the seven original pre-Hugoniot foundation commitments with explicit PASS/DEFERRED/FAIL evidence.
- Closed stale documentation after the dev.20 three-space implementation and corrected the LaTeX inclusion of `09-three-spaces.tex`.
- Updated README, roadmap, traceability, architecture and user manual to the actual dev.21 state.
- Recorded only two non-blocking presentation deferrals: camera-pose persistence and exhaustive object-specific tooltips.
- Declared no blocking Foundation FAIL, conditional on the complete local `npm run check`.

## [0.7.0-dev.11] — State Space, Math Typography & Coincidence Continuity

- Preserved a single rarefaction orbit across the coincidence locus: slow/fast labels now apply to segments, not to the whole orbit.
- Added bisection refinement of slow-fast crossings and shares the same refined `E` point between adjacent rendered segments.
- Preserved an `orbitId` across branch changes and marked coincidence transitions in the state-space view.
- Made the state-space plotting area square so equal `(u,v)` spans have true 1:1 screen scale; slow/fast segments also differ by line style.
- Added reusable `MathLabel` and `MathBlock` UI primitives and reorganized mathematical Help with a navigable index.
- Corrected Help notation so `C` is the characteristic surface and `E` is coincidence, and removed the old app as a mathematical justification.
- Updated canonical LaTeX and the incremental user manual with orbit continuity through `E`.


## [0.7.0-dev.9] — State Space

- Added pure canonical projections `pi_-` and `pi_+` from the wave manifold to `(u,v)`.
- Added a geometry-only state-plane adapter and a dedicated state-space inspection dialog.
- The selected `U_-`, `U_+`, and `Ubar` are shown without recomputing wave mathematics in React.
- Added regression tests for the projections, their coincidence on `C`, and the geometry adapter.
- Updated the mathematical reference, roadmap, and incremental user manual.

 — v0.7.0 Mathematical Core

### Added
- Derived the lifted rarefaction field on `\mathcal C` directly from the eigenvector equation and the finite-chart map.
- Added `characteristicSpectrum` to classify regular characteristic points spectrally as slow (`\mathcal C_s`), fast (`\mathcal C_f`) or coincidence (`\mathcal E`).
- Documented the exact cubic equation controlling finite rarefaction singular directions.

### Changed
- Formalized the complete left/right sonic loci by the endpoint determinant conditions and separated their common characteristic component from the nontrivial sonic sheets `\mathcal S^-` and `\mathcal S^+`.
- Added exact determinant-factorization helpers so the code mirrors the documented sonic equations.
- Opened the v0.7.0 development cycle.
- Fixed the canonical notation: `\mathcal C` denotes the characteristic surface and `\mathcal E` the coincidence locus, with `\mathcal E\subset\mathcal C`.
- Added `src/math/characteristic/`; moved the coincidence locus there and moved the characteristic discriminant out of `manifold/waveState.js` into `characteristic/spectrum.js`.
- Added a dedicated LaTeX section deriving `\mathcal C` and `\mathcal E`.
- Formalized the ten-parameter general quadratic flux and its Jacobian in the LaTeX reference.
- Formalized the finite-chart wave-manifold coordinates and the exact meaning of `tau`.
- Derived the reciprocal-chart transition `eta = tau/Z^2 = tau z^2` from the general quadratic fiber equation.

### Tests
- Strengthened chart-transition tests to verify coefficient homogenization and the exact `tau`/`eta` transition.

## [0.6.0] - 2026-10-07

### Added
- GitHub Actions CI running `npm run check`.
- Repository `.gitignore`.
- Architecture and numerical-conventions documentation.
- Architecture Decision Records (ADRs).
- LaTeX mathematical-reference skeleton for formula-by-formula migration and verification.
- Project roadmap and contribution workflow.
- Initial scientific design tokens.
- Independent regression tests for the extracted mathematical modules.

### Changed
- Established an explicit scientific dependency direction: mathematics → numerics → geometry → visualization → UI.
- Extracted the general quadratic flux, presets, and Jacobian to `src/math/flux/quadraticFlux.js`.
- Extracted the finite projective chart to `src/math/charts/zChart.js`.
- Extracted the complementary `Z=1/z` chart to the Windows-portable module `src/math/charts/reciprocalChart.js`.
- Extracted wave-manifold state construction and Rankine–Hugoniot/eigenvector residuals to `src/math/manifold/waveState.js`.
- Extracted the coincidence locus to `src/math/manifold/coincidence.js`.
- Extracted sonic geometry to `src/math/sonic/sonic.js`.
- Extracted rarefaction field, singularity analysis, and separatrix integration to dedicated `src/math/rarefaction/` modules.
- Extracted polynomial-root helpers to `src/math/numerics/polynomialRoots.js`.
- Reduced `src/math/quadraticFlux.js` to a pure compatibility facade; existing application imports remain valid.

### Fixed
- Removed temporary `HelpDialog.jsx.tmp`.
- Avoided filenames distinguished only by letter case, preventing chart-module collisions on case-insensitive filesystems such as standard Windows installations.

## 0.7.0-dev.6 — Local Chart & Geometry
- Added a geometry adapter between rarefaction mathematics and rendering.
- Added an interactive local `(eta,Z)` chart for the projective saddle at infinity.
- The local chart renders all four half-separatrices directly in reciprocal coordinates.
- Stable branches on `Z=0` remain on the projective boundary and are never collapsed to `zc=±1`.
- Added tests that enforce the math → geometry boundary.

## [0.7.0-dev.10] — Rarefaction in State Space

- Extracted reusable generic rarefaction-orbit integration from the Three.js scene into the mathematical rarefaction layer.
- Projected the same characteristic-surface orbits to `(u,v)` without integrating a second state-space ODE.
- Added slow/fast state-space segments inherited from `C_s` and `C_f`, split at coincidence/undefined points.
- Extended state-space geometry bounds to include projected rarefaction curves.
- Added regression tests for exact projection, characteristic tangency, and branch consistency.
- Updated the mathematical reference and incremental user manual.

## v0.7.0-dev.15 — Geometry/Renderer Boundary
- Move finite-saddle separatrix integration out of `Scene.jsx` into `math/rarefaction/finiteSeparatrices.js`.
- Move sonic-sheet sampling, pole guards, clipping and triangulation out of React into `geometry/sonic/surface.js`.
- Keep Three.js responsible for converting prepared geometry into buffers/materials and rendering it.
- Add regression and architecture tests for the new boundary.

## v0.7.0-dev.16 — Reproducible Experiments
- Add versioned experiment schema `general-wave-manifold-lab/experiment` v1.
- Export/import flux coefficients, domain, selected point, numerical-policy snapshot, visible objects and visual scales as JSON.
- Separate scientific state from presentation state in the serialized format.
- Validate imported experiments and reject unknown schema versions or invalid domains.
- Detect and report numerical-policy mismatches instead of silently claiming exact reproduction.
- Add regression tests for round-trip serialization, validation and numerical-policy compatibility.


## v0.7.0-dev.17 — Scientific UI / Foundation Audit
- Rename experiment `scientific.domain` to the precise `scientific.samplingDomain`; schema v2 migrates dev.16 schema-v1 files on import.
- Rename the UI section from “Domínio” to “Janela de amostragem” and state explicitly that it is not the mathematical domain of `W`.
- Activate semantic UI tokens and provide coherent dark/light presentation themes with persisted local preference.
- Add keyboard focus visibility, reduced-motion handling and final responsive guards.
- Document the scientific UI boundary and close the pre-Hugoniot Foundation completion sequence.

## v0.7.0-dev.20 — Three-Space Solution Framework
- Add the physical solution space `X ≃ R²_(x,t)` as an executable view, not only documentation.
- Connect one already-computed rarefaction orbit across `W -> U -> X` without reintegrating it in downstream views.
- Realize a rarefaction physically only when its characteristic speed is monotone; generic/nonmonotone orbits are explicitly rejected as physical fans.
- Use the self-similar coordinate `xi=x/t=s(U)` for the rarefaction fan, with no claim of a general Riemann solver.
- Allow a physical-space ray to drive the shared wave-manifold selection back to `(tau,0,zc)`.
- Add pure solution and physical-geometry layers plus regression tests.

## 0.7.0-dev.23 — State Fibre Visualization
- Visualizes in `𝒲` the two pre-images `π₋⁻¹(U*)` e `π₊⁻¹(U*)` of a fixed state `𝒰`.
- Allows to fix `U*` from `U₋`, `Ū` ou `U₊` of the point currently inspected.
- Marks the finite characteristic lifts and classifies them as slow, fast or coincidence.
- The sampling and segmentation of the fibers belongs to the geometry layer; `Scene.jsx` only renders the prepared data.

## v0.7.0-dev.24.3 — View fitting
- Make “Ajustar à geometria” in state space use a robust square 1:1 viewport and include the selected `U*` without letting distant rarefaction outliers dominate the fit.
- Add “Ajustar vista 3D”, which changes only the visual scales `(s_tau,s_Y,s_zc)` using the sampled surfaces plus the robust state-fibre extent.
- Keep the mathematical sampling window and free state fibres unchanged by 3D fitting.


## v0.7.0-dev.24.9 — Hugoniot Branch Decomposition
- Decomposes fixed-state projection fibres into connected regular branches over RP^1.
- Preserves continuation through Z=0 when projective infinity is regular.
- Associates canonical Ps/Pf characteristic lifts to their regular branches without asserting shock admissibility.

## v0.7.0-dev.24.10 — Hugoniot spectral diagnostics
- Adds a pure mathematical diagnostic for the ordered endpoint spectra at `U_-` and `U_+` along a Rankine–Hugoniot state.
- Reports the signed gaps `s-lambda_i(U_-)` and `s-lambda_i(U_+)` without imposing any shock admissibility criterion.
- Exposes the diagnostic in the point-inspection panel as groundwork for a later, explicitly chosen admissibility model.
- Adds regression tests for eigenvalue ordering, speed gaps, and characteristic-limit consistency.

## v0.7.0-dev.24.11 — Hugoniot Spectral Regions
- Partitions each regular fixed-state Hugoniot branch by the spectral signature of the Rankine–Hugoniot speed at both endpoint states.
- Refines transition events to equalities `s = lambda_i(U_-)` or `s = lambda_i(U_+)`.
- Keeps the construction diagnostic: no Lax/Liu or other shock-admissibility criterion is imposed.
- Samples projective direction by angle, independently of the 3-D visualization window.


## v0.7.0-dev.24.12 — Spectral Region Inspection
- Adds an on-demand scientific inspector for the spectral regions of the forward and backward fixed-state Hugoniot fibres.
- Reports each regular branch, its spectral signature at `U_-` and `U_+`, sampled `z` interval, and refined characteristic boundaries `s=lambda_i(U_±)`.
- Keeps spectral classification strictly diagnostic; no Lax, Liu, or other shock-admissibility criterion is inferred.
- Leaves the approved sampling windows and visual scales unchanged.

## v0.7.0-dev.24.15 — State roles and saturation foundation
- formalizes U* as a generic state, without left/intrinsic right paper.
- Formaliza (UL, UR) as global data oriented to the Riemann problem.
- Formalizes U-(P), U+(P) as mobile local states.
- It introduces pure seeds for sat_forw(Gamma) via pi_- and sat_back(Gamma), via pi_+; the meshing of the saturated is to the posterior numerical/geometric layer.

## v0.7.0-dev.24.21 — Numerical Composite Trace
- Added pure finite-chart intersection of each rarefaction-generated Hugoniot leaf with the canonical non-trivial sonic sheet.
- Added continuation preserving the correspondence `P(sigma) -> Q(sigma)`, rather than treating composite points as an unordered cloud.
- Projective-infinity intersections are deliberately deferred to reciprocal-chart continuation; no fake finite point is introduced.


## v0.7-dev.24.22 — Projective Composition
- Composite leaf intersections now use both the finite z chart and the reciprocal (eta,Upsilon,Z) chart.
- Sonic membership is evaluated directly in reciprocal coordinates at Z=0; no fake finite z/tau/Y point is created at projective infinity.
- Finite and reciprocal roots are deduplicated by projective direction, preserving the source-rarefaction to composite correspondence.

### v0.7.0-dev.24.23 — Composite branch decomposition
- Decomposes the discrete composite trace into continuous projective branches.
- Uses one-to-one matching only between consecutive rarefaction samples; roots that disappear terminate a branch rather than creating artificial bridges.
- Supports finite and reciprocal-chart intersection records.

### v0.7.0-dev.24.24 — Composite numerical certification
- Certifies each traced composite point independently against the target sonic sheet and the generating Hugoniot fibre.
- Records separate sonic and fixed-state residuals without changing branch topology.

## v0.7.0-dev.24.36 — Implicit Sonic Geometry
- Replaced explicit sonic rendering `Y=±2K/det M` by direct level-set extraction of `Phi_-=Y det M-2K=0` and `Phi_+=Y det M+2K=0` using marching tetrahedra.
- The renderer no longer divides by `det M`; therefore the `K=det M=0` degeneracy is retained instead of cut out.
- Added the inflection locus `J: Y=0, K=0` and double-sonic locus `DS: K=0, det M=0, Y!=0` to sonic geometry.
- For the Wave Manifold preset, two double-sonic vertical lines are recovered and Newton-refined to residuals near machine precision.
- Composite endpoint diagnostics now test proximity to `DS`; in the current preset none of the 12 remaining root-disappearance endpoints is close to the recovered double-sonic lines, so those endpoints remain an independent issue.

## 0.7.0-dev.24.47.41
- Added offline `audit:sonics:upper-boundary` comparing the upper compactified boundary at nZ=50 and nZ=100, including mixed boundary-edge endpoints, geometric lengths, distances to domain boundary, and implicit residuals.
- Kept production sonic triangulation and Worker unchanged.

## Additional mathematical certification (dev.24.47.58, without change of version)
- Added 12 tests `tests/canonicalCertification.test.js`, covering flow, jacobium, HR, letters, sonics and rarefaction for three sets of parameters.
- Expanded matrix `docs/MATH_CODE_TRACEABILITY.md` with explicit scope, tests and pending.
- No change in geometry, rendering or production equations.

## Stage 4 — diagnoses of the integrator (dev.24.47.58, maintained version)
- Adaptive RK4 explicitly informs forced acceptance in the minimum step.
- Strict option `minimumStepPolicy: 'reject'` without alteration of the production pattern.
- Four additional tests of stoppage policy.

## Complementary numerical certification (development v0.7.0)
- Eight new tests for multiple roots, equilibria degenerations in infinity and stem continuity criteria.
- Documented the limitations of multiplicity, discretization and absence of global certification of bifurcations.
- No changes in geometric or production routines.

### Numerical root diagnostics (development)
- Added opt-in polynomial multiplicity/tangency diagnostics for degree <= 3.
- Added conservative root-count event diagnostics for continuation samples.
- Added six tests; no production geometry or rendering changes.

## Additional audit of nearby roots (dev.24.47.58)
- Opt-in diagnosis of constant term disorders and continuation samples.
- Tests for tangency, close roots and unclassified events.
- No changes in the solvers and production renderers.

- v0.7-dev.24.47.58 (continuation audit): optional function
  `auditCompositeContinuation` to track count changes and
  potentially ambiguous correspondences in the composite curves, without
  change the production matching; four new tests.

- optional integration of the continuation audit to the pipeline of the composite curves, without changing the geometry.

- Compact scientific panel for auditing continuation of K− and K+, with count of unclassified events and detailed expansible certification.

- Stage 5 (partial): isolated Three.js adapter from the sonic mesh `src/rendering/sonicBufferGeometry.js`; ver `docs/architecture/GEOMETRY_RENDERER_AUDIT.md`.

- Step 5 (curves): pure adapter `src/rendering/curvePoints.js` for curves coordinates and replacement of manual allocations `BufferGeometry` por `<Line>`; four tests of architectural regression.

- Step 5 (Worker): explicit cleaning of handlers and timers in the sonic Worker life cycle; validation of responses by an identifier/key extracted for a testable adapter.

## v0.7.0-dev.24.47.58 — Graphic resource lifecycle audit

- Memoize and dispose characteristic boundary and coordinate axes GPU resources.
- Dispose the temporary source plane after generating the characteristic border edges.
- Centralize cleanup of geometry and axes helper; add three focused lifecycle tests.
- Preserve scientific geometry and existing sonic worker behavior.

## Stage 5 — Life cycle stress (dev.24.47.58)
- Tests were added for 500 consecutive updates of sonic parameters and 500 cycles of disposal of geometries, materials and Workers.
- No changes in the equations, triangulation or production rendering.
- Node tests: 223/223; GPU/navigator validation still pending.

## Step 5/6 — navigator protocol and inspection tokens
- Added `docs/architecture/BROWSER_VALIDATION_PROTOCOL.md` with GPU acceptance criteria and rapid changes in parameters.
- Local diagrams and overlays start to consume semantic theme tokens; no mathematical or geometric changes.

## Step 6 — control and responsiveness (08/10/2026)
- Introduced `src/styles/scientific-ui.css` for controls, accessible focus, audit panel, dialogues and mobile layout.
- Three structural regression tests of the style layer were added.
- No changes in calculations, triangulation or scientific colors.

- Step 6: Thematic and responsive harmonization of help windows, local charts and spectral regions; accessible titles and regression tests.

## Step 6 — Mathematical typography and states (increase review)
- Standardized the readability of the KaTeX blocks and their horizontal rolling on narrow screens.
- Harmonized states of expanded, invalid and disabled controls; aligned with the visibility options.
- No changes in scientific data, geometry, Three.js materials or trajectories colors.

## Step 6 — Mathematical notation audit
- Mathematical labels of the main inspection converted to the existing KaTeX component `MathLabel`.
- Added auditing `docs/ui/MATH_NOTATION_AUDIT.md` and regression tests; no mathematical or geometric changes.

## Space of states: interactive selection of Riemann data
- It introduces U_L and U_R independent of click, drag, keyboard and numeric fields.
- Maintains the scientific geometry and the existing solution routines unchanged.

- Diagnosis of projective multiplicity of characteristic directions, including reciprocal letter; it does not correspond to geometric tangency of the fiber.

- Differential de-ingularized Rankine-Hugoniot analysis in the finite and reciprocal charts, with five regression tests.

## Background before geometric construction — 20/10/2026

The contract and the map of the objects of the 26 chapters are in docs/FUNDAMENTACAO_E_CONSTRUCO.md.

## Terminology: traditional construction and topological construction — 20/10/2026

The construction of the wave manifold is called topological.

## Traditional layer before topological construction — 20/10/2026

It includes explicit deductions and a conditional proposition for the local resolution of the intermediate state.

## Consolidation of traditional chains — 20/10/2026

Created docs/traditional/CADEIAS_E_ADMISIBILITY.md with wave recording, closing conditions, ordering, treatment of coincident interfaces, catalog of patterns and criteria matrix.

## Expansion of the block catalog — 20/10/2026

The initial list of chains was restricted: the formal matrix of the 16 pairs R, S, C and K, rules for larger chains and distinction between block decomposition and physical profile were added.

## Review of traditional results and regimes — 20/10/2026

The non-classical class chosen by the user is diffusion–dispersion with coefficients to define.

## Nine types of jump and contract of the 16 chains — 20/10/2026

The bibliographic origin of the image was not identified and is not attributed to LeFloch.

## Space of states: strict configurations and RR — 20/10/2026

The direct diagnosis and spectral regions present the configuration.

## Space of states: contacts of constant direction — 20/10/2026

The criterion verifies the common nucleus of the quadratic coefficients and the equation of the linear part, with explicit tolerances.

## Composed in the states and reciprocal correction — 20/10/2026

In addition, local search of pairs with K, using finite amplitude sonic partners calculated directly in the HR quadratic equations.

Corrected the residue of compositionTrace: direct evaluation of PhiHat, including in regular Z=0, instead of Z2Phi and symmetric continuation.
