# Mathematical reference guide

The objective is to document the constructions of Riemann in the space of states, their surveys to the wave manifold and their physical achievements.](../OBJETIVOS_E_ESCOPO.html).

# Sources and reading

The priority of writing and review is now the [traditional autonomous layer]](../traditional/README.md)The 26 chapters below preserve the existing material; its order in the application still does not represent this separation in layers.

| Fonte | Current responsibility |
|---|---|
| `main.tex` and its included files | Canonical reference of core formulas, letters, sonics, rarefactions, Hugoniot and definitions of composites |
| `01-problema-de-riemann.html` | Initial formulation and similarity equation displayed in the application |
| `02-leis-conservacao.html` | Weak solutions and deduction of Rankine–Hugoniot displayed in the application |
| `03-espectro.html` | Eigenvalues and spectral classification displayed in the application |
| `04-rarefacoes.html` | Local construction of regular fans, hypotheses and numerical limits displayed in the application |
| `05-choques-hugoniot-lax.html` | Jumps, oriented fibers, strict inequalities and limits of the classification implemented |
| `06-entropia-admissibilidade.html` | Entropy–flow compatibility, jump production and distinction between criteria and evidence |
| `07-variedade-construcao.html`, `08-deducao-coordenadas.html` | Jump ratio, diagonal extension and coordinate deduction |
| `09-carta-finita.html`, `13-carta-reciproca.html` | Regular domains, speed, complete transitions and card boundaries |
| `10-estados-projecoes.html`, `11-fibras-hugoniot.html`, `12-projecao-hugoniot.html` | Local states, oriented fibers, projections and numerical coverage |
| `14-coincidencia.html` | Own surveys, multiplicity, scalar points and root detection limits |
| `15-sonicas.html`, `16-inflexao-dupla-sonica.html` | Complete/reduced conditions, intersections, genuine nonlinearity and double sonic conventions |
| `17-campo-rarefacao.html`, `18-separatrizes.html` | Designed tangency, field parameters, orientation between letters and approximation of separatrizes |
| `19-ondas-compostas.html` | EDO, saturations, selection of branches, physical conditions and limitation of reciprocal residue |
| `20-cadeias-riemann.html` | Chains, initial trace, candidate profiles and compatibility between the three spaces |
| `21-transformacoes-afins.html` | Flow transport, Riemann data, proper directions and entropy pairs |
| `22-classificacao-estados.html` | Local spectrum, conic type, tolerances and parameter space cuts |
| `23-diagnosticos-numericos.html`, `24-auditoria-matematica.html` | Reproduction of experiments, waste scale, criteria and audit limits |
| `25-ambientes.html`, `26-guia-leitura.html` | Purpose of views, development sequence, sources and pending |
| `src/components/DocumentationContent.jsx` | Registration of 26 sections: titles and order, without copying the scientific text |
| `../architecture/TRACEABILITY.html` | Correspondence between definitions, implementation and evidence; contains historical tables identified |

The 26 HTML files are consumed directly by Documentation and Help, without copying the text in JSX. `main.tex` need a review of origin before being treated as part of the compiled reference.

# Editorial criteria

Applying the [reasoning contract and construction](../FUNDAMENTACAO_E_CONSTRUCAO.html) The map of this document covers the blocks of the 26 chapters and distinguishes local correspondences from global pending.

Distinguish a continuous mathematical result of its sampled numerical test and record the relationship between the three spaces when there is implemented construction.

Results of the literature need an identifiable reference and location of the result used.](../BIBLIOGRAPHY.html)The current reference does not represent a completed bibliographic review.

The renderer accepts titles, paragraphs, bold, italics, HTTP/HTTPS links, local figures in /docs/, math between dollars and blocks delimited by two lines of double dollars.

# # Sequence of consolidation

1. Migrated introductory block: formulation, weak solutions, spectrum, rarefactions, shocks/Lax and entropy.
2. Block of the migrated variety: construction, finite/reciprocal letters, local states and Hugoniot projections.
3. Rarefaction block, separatrizes and migrated compounds: projection and their singular points, factor of orientation between letters, EDO and saturation, selection limits and reciprocal residue.
4. Chain block and migrating classification: weak solution conditions, limited initial trait, limits of candidate profiles, invariance and separation between local spectrum and parameter diagrams.
5. Consolidate bibliographic references and parameter classification without assigning global coverage to numerical cuts.

The coincidence block, sonic, inflection and sonic double has already been migrated, with distinction of the complete determinants and reduced factors, deduction of the relationship between K and the derivative itself and qualification of the numeric labels.

After each block: check the formulas and hypotheses, test interpretation and mathematical rendering, execute the project checks and inspect the presentation in the browser before declaring visual validation.

# Verification of migration — 20/10/2026

The rendering test imports this complete record, verifies the order and the sources, checks the HTML marking and the pre-rendered expressions.

In this step, lint, 738 tests and build passed; the build maintains the JavaScript package size warning.

The next fronts are to consolidate the bibliography with location of the results used, to check the presentation in the browser and to treat separately the mathematical and numerical corrections registered in TRACEABILITY.md.

# First full reference chapter

[11-fibras-hugoniot.html](11-fibras-hugoniot.html) brings together definitions, deduction, sources consulted with scope, exact triangular example, figure in the three spaces and reproducible tests.](../examples/README.md) The example verifies a weak solution strictly Lax 2 in the extremes; it does not demonstrate global classification or uniqueness.

This does not replace the visual inspection of the page in the browser.

# Additional studies of reference

## Algebraic Atlas of the parameters

The research chapters [27 — ten parameters and homogenization](27-atlas-parametros-variedade-ondas.html), [28 — generic letter](28-forma-normal-generica.html) and [29 — global atlases](29-atlas-global-fluxos.html) Chapter 29 provides the coverage of the quadratic parts, stabilizers and residual linear classes, including the exceptional sectors.

The [map of the 26 chapters](../DOCUMENTATION_COVERAGE.html) The advanced studies complete the blocks of composts, separators and classification with reproducible data and explicit limits.

[17-campo-rarefacao.html](17-campo-rarefacao.html) includes an exact fast fan, its orbit in the feature, orientation in the cards and comparison with the interpolation of the application.](20-cadeias-riemann.html) includes an exact two-shock chain, its intermediate state and a fault of current parameterization explicitly demonstrated. `wavePatternsReference.test.js`; the bibliographic map records the parts consulted and the examples deduced in the project.

[19-wave-composts.html](19-ondas-compostas.html) adds a double-sonic branch, its physical junction and an exact viscous profile for the isolated shock.](18-separatrizes.html) presents the exact stable boundary and the integration of four halves; [22-classification-states.](22-classificacao-estados.html) derives four types of conic; [21-transformations-affins.html](21-transformacoes-afins.html) These cases are conferred by `advancedReference.test.js`.
