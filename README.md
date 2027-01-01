# XSS Defense Lab

An original application-security engineering portfolio by **Eric Amoh Adjei**, building on six historical CSC442 Secure Coding investigations at the University of Advancing Technology. The original Google XSS Game and its challenge solutions are not reproduced.

## Six security modules

| Module | Primary defensive control |
| --- | --- |
| Catalog search | Escaped HTML text, bounded query |
| Message board | Plain-text SQLite storage, safe DOM rendering |
| Image gallery | Exact identifiers mapped to fixed local assets |
| Countdown timer | Bounded integer, trusted code |
| Onboarding navigation | Approved local destination mapping |
| Resource selector | Fixed local executable module manifest |

## Run locally

Requires Node.js 24.24.0 and npm 11.21.3.

```bash
npm ci
npm run typecheck
npm run build
npm start
```

Open http://127.0.0.1:3000/ while the terminal runs. Stop with Ctrl+C. Use only synthetic input; after stopping the server, `npm run reset-data` resets the designated message store. The service binds loopback and is not designed for public deployment.

## Verify

```bash
npm run test:unit
npm run test:integration
npx playwright install chromium
npm run test:browser
```

Run these after building. On supported Linux, install system dependencies with `npx playwright install --with-deps chromium`. The pinned workflow verifies all 24 case scenarios in each of two security profiles and the 76-instance regression baseline.

This repository independently reproduced the development baseline in [its first post-merge main workflow](https://github.com/amoheric/xss-defense-lab/actions/runs/53215243484): **76/76 selected tests passed** (7 unit, 13 integration, 56 browser; 0 failed/skipped), on matching Chromium. See the [technical evaluation](docs/TECHNICAL_EVALUATION.md) for the exact evaluated commit and limitations.

## Engineering documentation

- [Portfolio case study](docs/PORTFOLIO_CASE_STUDY.md)
- [Technical evaluation](docs/TECHNICAL_EVALUATION.md)
- [Requirements traceability](docs/REQUIREMENTS_TRACEABILITY.md)
- [Architecture](architecture/SYSTEM_ARCHITECTURE.md)
- [Module contracts](architecture/MODULE_CONTRACTS.md)
- [Threat model](architecture/THREAT_MODEL.md)
- [Security policy](SECURITY.md)
- [Third-party notices](docs/THIRD_PARTY_NOTICES.md)

This source-only portfolio uses synthetic data and selected deterministic tests, not universal XSS prevention, production assurance, cross-browser verification or compliance certification. No third-party testing is authorized. Original coursework, private locators, screenshots and internal development history are excluded. The package is marked private in npm metadata and is not published to npm; this does not restrict the visibility of the source repository.

Original project materials are licensed under [MIT](LICENSE); third-party rights remain separate.
