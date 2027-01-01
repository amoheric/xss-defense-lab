# XSS Defense Lab — system architecture

**Version:** v1.0.0 source-only portfolio snapshot | **Owner:** Eric Amoh Adjei | **Design date:** 2027-01-01

## Architectural objective

One original, local, secure-by-default web application that demonstrates six distinct trust boundaries with reproducible controls. It is not a recreation of the Google XSS Game, a public vulnerable target, a production service, or a general-purpose scanner. The user operates the lab on their own machine; all records and assets are synthetic.

## Container and data-flow view

```mermaid
flowchart LR
  U[Local learner or test runner] -->|Interaction| B[Browser: fixed UI and client modules]
  B -->|Same-origin HTTP / JSON| S[Express route layer]
  S --> V[Input validation and typed contracts]
  V --> C[Catalog and timer controllers]
  C --> E[Trusted EJS templates]
  E -->|Escaped HTML| B
  V --> M[Message repository]
  M -->|Bound parameters| D[(Local SQLite)]
  M -->|JSON data through server| B
  B --> F[Finite selector and route maps]
  F --> G[Packaged images and trusted modules]
  S --> G
```

**TB-01:** browser → server request, query/body/headers. **TB-02:** server → HTML document or JSON, separate content types and contexts. **TB-03:** SQLite → rendering (stored text remains untrusted). **TB-04:** fragment → client selector and DOM. **TB-05:** route ID → navigation. **TB-06:** resource ID → executable module. **TB-07:** developer/CI build → packaged assets, dependency and test boundary. **TB-08:** browser network/environment → loopback lab only.

## Component responsibilities

| Component | Responsibility | Control boundaries |
| --- | --- | --- |
| Express application | Exact routes, host/origin checks, bounded input, static asset serving, errors, headers | TB-01/02/08 |
| Trusted view templates | Fixed page structure, escaped text interpolation, no user-controlled template or tag names | CTRL-001, CTRL-004 |
| Catalog | Immutable, synthetic deterministic fixture; search and result IDs | CTRL-001 |
| Message repository | Store plain text, prepared statements, stable ordering, resettable local database | CTRL-002, TB-03 |
| Browser client | Fixed element names, text sinks, trusted listeners, no HTML construction from input | CTRL-002/003/004 |
| Selector and navigation maps | Own-entry exact lookup; fixed local route and image mappings | CTRL-003/005 |
| Resource manifest | Fixed module entry points with deterministic activation lifecycle | CTRL-006 |
| Test harness | Programmatic server start, temp DB, browser contexts, configuration pinning | REQ-LAB-01/02/03 |

## Planned repository layout

```text
src/
  server/
    app.ts              # App factory: fixed routes/middleware
    main.ts             # Loopback listener, validates config
    security/           # Host/origin checks, limits, headers, validators
    modules/            # Catalog, message, timer, page controllers
    storage/            # SQLite repository, schema, reset
  client/
    messages.ts
    gallery.ts
    timer.ts
    navigation.ts
    resources.ts
    gadgets/            # Fixed, harmless locally authored modules
  shared/               # Typed data contracts, validation where shared safely
views/                  # Fixed trusted EJS templates
public/                 # Local original CSS/images only
tests/
  unit/
  integration/
  browser/
  support/              # Test app factory, fixtures, isolated policy experiments
architecture/           # Architecture decision and contract documents
docs/                   # Public engineering documentation
.github/workflows/      # CI, after test implementation
```

Build output: compile server and client with separate TypeScript configs, preserve native ESM imports, copy trusted views/static assets into a fixed distribution directory; only designated client bundle/assets are served. Never serve repo root, source tree, database, test fixtures or reports. No user-supplied file paths. Application start and test harness are distinct entry points. CI and package contents are verified before release. Paths above describe future files, not implemented artifacts.

## Alternatives

A frontend SPA, microservices, remote database, Docker-only workflow and rich-text editor are unnecessary for these six mechanisms. A server-rendered shell and native browser APIs expose relevant trust boundaries and reduce attack surface. TypeScript strict mode assists explicit contracts but does not replace runtime validation. Docker is not a prerequisite; an isolated test environment may be used for browser/policy experiments.

See [module contracts](MODULE_CONTRACTS.md), [threat model](THREAT_MODEL.md), [requirements](../docs/REQUIREMENTS_TRACEABILITY.md), and [technical evaluation](../docs/TECHNICAL_EVALUATION.md).
