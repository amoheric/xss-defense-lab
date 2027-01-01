# Threat model — local XSS Defense Lab

**Design threat model, not a completed penetration test.** Method: data-flow decomposition and STRIDE-inspired threat prompts, with qualitative implementation priorities rather than invented CVSS or risk probabilities.

## Assets, actors and assumptions

| Asset | Value / boundary |
| --- | --- |
| A1 Browser document and execution context | Preserve separation of data and code |
| A2 Synthetic message records | Integrity, bounded persistence and private local storage |
| A3 Approved routes, images and executable resources | Only known destinations and code selected |
| A4 Build artifacts, dependencies and test data | Integrity and reproducibility; no unsafe fixture in release |
| A5 Evidence and logs | Truthful outcomes, no raw coursework or private details |

Actors: owner/learner, untrusted input sender (modeled even on loopback), local browser, developer/CI and dependency publisher. No identities, sessions, production server, remote attacker lab access or privileged user role are intentionally provided. A hostile local process or compromised host can bypass many application controls; OS isolation is outside the app's guarantee. Loopback reduces exposure but is not sufficient against other websites or local processes. HTTP only for local use; no TLS claim.

## Threat register

| ID | Threat / boundary | STRIDE-oriented concern | Pre-control priority | Countermeasure / requirement | Verification / residual |
| --- | --- | --- | --- | --- | --- |
| TH-01 | Request text interpreted as response markup (TB-01/02) | Tampering / elevation | High | CTRL-001, REQ-001-B | T-001-02/03; new output contexts require review |
| TH-02 | Retrieved stored text interpreted as markup (TB-03) | Tampering / elevation | High | CTRL-002, REQ-002-B | T-002-02/03; storage compromise outside scope |
| TH-03 | Fragment influences DOM structure or image URL (TB-04) | Tampering | High | CTRL-003, REQ-003-B | T-003-02/03; trusted assets still require review |
| TH-04 | Timer input becomes executable code (TB-01/02) | Elevation | High | CTRL-004, REQ-004-B/C | T-004-02/04; future script contexts independent |
| TH-05 | Untrusted navigation to code or unintended destination (TB-05) | Spoofing / tampering | High | CTRL-005, REQ-005-B | T-005-02/03; no protected routes in scope |
| TH-06 | Arbitrary executable-resource selection (TB-06) | Elevation / tampering | High | CTRL-006, REQ-006-B | T-006-02/03; trusted dependency compromise remains |
| TH-07 | Cross-origin website sends requests to local service or forged host (TB-01/08) | Spoofing / tampering | High | REQ-LAB-01, exact host + Origin, same-origin JSON, no CORS | T-LAB-01A/B; hostile local process still out of scope |
| TH-08 | Excessive input or record growth (TB-01/03) | Denial of service | Medium | Bounded queries/body/message count, explicit errors | T-001-04, T-002-04, T-LAB-01C; no DoS resilience guarantee |
| TH-09 | Raw error, private DB, coursework or fixture served (TB-02/07) | Information disclosure | High | Fixed static directory, generic errors, data/test paths excluded | T-LAB-01D; owner release review required |
| TH-10 | Dependency/build changes compromise executable assets (TB-07) | Tampering / elevation | High | Exact pins, lockfile, audit review and staged package inspection | T-LAB-01D/03; supply-chain attacks not comprehensively assessed |
| TH-11 | Test policy masks vulnerable implementation or external call (TB-07/08) | Elevation / tampering | High | REQ-LAB-01/02, separate primary control and CSP profiles, no external requests | T-LAB-01E/02; test environment may not model all browsers |
| TH-12 | Misleading test report, silent skip or evidence mismatch (TB-07) | Repudiation | Medium | REQ-LAB-03, exact run metadata, failures/skips explicit | T-LAB-03; review required |

High = core trust boundary, code interpretation, application isolation or evidence release blocker; medium = bounded operational integrity risk. No calculated likelihood or post-control risk score until actual verification. See [technical evaluation](../docs/TECHNICAL_EVALUATION.md) for selected observations; the threat register is not proof of elimination.

## Defense in depth and non-goals

Headers: restrictive CSP profile, no sniffing, frame protection and no-referrer policy; no inline executable code; no network APIs beyond same-origin message fetch. Reject mismatched Host; state-changing JSON requires exact Origin. No proxy, no wildcard binds, no inbound public network. Other security classes (full authorization, authentication, OS hardening, SSRF scanning, supply-chain assurance) are not claimed by these controls.

Reference: [OWASP Threat Modeling Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Threat_Modeling_Cheat_Sheet.html). Data flows and trust boundary IDs appear in [system architecture](SYSTEM_ARCHITECTURE.md); specific contracts in [module contracts](MODULE_CONTRACTS.md).
