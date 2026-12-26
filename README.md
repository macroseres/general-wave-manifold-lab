# General Wave Manifold Lab

An interactive laboratory for the 2×2 Riemann problem with quadratic flux. It solves the problem in state space, builds the same solution on the three-dimensional **wave manifold**, and shows it in physical space, so the three views can be read side by side.

Current package version: **v0.19.0** · [Releases](https://github.com/macroseres/general-wave-manifold-lab/releases) · [Changelog](docs/translations/en/CHANGELOG.html) · [MIT License](LICENSE)

| State space | Wave manifold |
| --- | --- |
| ![A slow shock followed by a fast composite wave from U_L to U_R in the state plane](.github/images/states.jpg) | ![The same solution drawn as arcs on the wave manifold](.github/images/manifold.jpg) |

*The same solution in both spaces: a slow shock from U_L to U_M, then a fast composite wave (shock and rarefaction) to U_R.*

## The problem

For the system of conservation laws

```math
U_t + F(U)_x = 0,\qquad U=(u,v),\qquad F=(f,g),
```

with initial data $U_L$ for $x<0$ and $U_R$ for $x>0$, and the general quadratic flux with ten real coefficients

```math
\begin{aligned} f(u,v)&=a_{20}u^2+a_{11}uv+a_{02}v^2+a_{10}u+a_{01}v,\\
g(u,v)&=b_{20}u^2+b_{11}uv+b_{02}v^2+b_{10}u+b_{01}v. \end{aligned}
```

## What it does

The app has four workspaces, all sharing the same flux and Riemann states:

- **States.** Place $U_L$ and $U_R$, then search for the wave chains that connect them. The plane shows the Hugoniot curves, rarefactions, composites and wave curves. State space can also be seen on a compact disk or, by stereographic projection, on a 3D sphere. For each shock of a chain, the viscous profile can be drawn as an orbit and as $u(\xi)$ and $v(\xi)$. The $(x,t)$ diagram and the profiles open beside it, linked by $\xi=x/t$.
- **Manifold.** A 3D scene with the characteristic, sonic and Hopf surfaces, the coincidence, inflection and double-sonic curves, and the slow, fast and reflected fast waves. The intermediate state can be built here independently and then compared with States.
- **Parameters.** Edit the ten coefficients, change variables, and explore maps of the flux: normal forms, the Palmeiras and Schaeffer–Shearer families, and the regions bounded by the curves of the wave manifold.
- **Documentation.** The mathematical chapters and the user manual, inside the app.

Solutions are selected by a declared admissibility criterion: Liu (the default), Lax, an entropy pair, a viscous profile with $B=I$, or no selection. The **Experiment** menu includes an example of each of the 16 two-wave chains made of shocks (S), rarefactions (R), composites (K) and contacts (C), along with cases from the literature.

The interface is available in Portuguese and English and follows the browser's language by default.

## Getting started

You need [Node.js](https://nodejs.org) 20.19 or later in the 20 series, or 22.12 or later.

```bash
git clone https://github.com/macroseres/general-wave-manifold-lab.git
cd general-wave-manifold-lab
npm ci
npm run dev
```

Open the address that Vite prints. To see a complete solution, open the **Experiment** menu (the flask icon) in States, choose **SK**, keep the active layers, and then switch to **Manifold**.

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server |
| `npm test` | Runs the test suite |
| `npm run lint` | Runs ESLint |
| `npm run build` | Builds for production into `dist/` |
| `npm run check` | Runs lint, tests and build; use it before every commit |

To serve the build from a sub-path, set `VITE_BASE` when building, for example `VITE_BASE=/lab/`. The `audit:*` scripts in [package.json](package.json) are numerical checks for specific surfaces and curves.

## Scope and limits

This is research software. Finding and validating a chain is numerical evidence under the chosen criterion; it is not a proof that the solution exists globally, is unique, or that every solution was found.

- Only quadratic fluxes with two states are supported.
- Contacts are available only for families with a constant characteristic direction.
- On the manifold, arcs that cross $z=\infty$ stop there, and points at $z=\infty$ are not drawn.

The [objectives and scope](docs/translations/en/OBJETIVOS_E_ESCOPO.html) page states what counts as a candidate, a validated solution and an open question.

## Documentation

The documents are HTML files. The easiest way to read them is the **Documentation** workspace of the app; GitHub shows their source instead of the formatted page. They are written in Portuguese, with English versions in [docs/translations/en](docs/translations/en).

| Where | Contents |
| --- | --- |
| [docs/user-manual](docs/translations/en/user-manual) | How to use the workspaces, chains and experiments |
| [docs/mathematics](docs/translations/en/mathematics) | The mathematical reference, in 30 chapters |
| [docs/traditional](docs/translations/en/traditional) | The construction in state space: chains, composites and admissibility |
| [docs/architecture](docs/translations/en/architecture) | Software and numerical design notes |
| [Notation](docs/translations/en/NOTACAO.html) | Symbols, and the names of points and arcs |
| [Bibliography](docs/translations/en/BIBLIOGRAPHY.html) | Sources and how each one is used |

## Project structure

```text
src/math/          flux, charts, shocks, rarefactions, admissibility, solver
src/geometry/      curves, surfaces and waves computed from the mathematics
src/rendering/     conversion of the geometry to three.js
src/components/    React interface
src/experiment/    examples and the experiment file format
src/localization/  English catalog
tests/             automated tests
docs/              documentation
```

Dependencies point one way: **mathematics → geometry → rendering → interface**. The mathematics does not depend on React or three.js, so every object can be tested without the interface.

## Contributing

Run `npm run check` before committing. The [contribution guide](docs/translations/en/CONTRIBUTING.html) covers the steps for scientific changes, starting with the mathematical documentation.

Versions follow `MAJOR.MINOR.PATCH`: PATCH for corrections, MINOR for new features and MAJOR for incompatible changes.

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 Edwin López.
