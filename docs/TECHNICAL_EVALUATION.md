# Technical evaluation

**Owner:** Eric Amoh Adjei  
**Evaluated baseline:** private development v1.0.0, 2027-01-01.  
**Scope:** historical development observations and independent reproduction in this portfolio repository.

## Method and research conclusions

Six educational XSS mechanisms motivated six original secure application workflows. Each maps an input/processing context to a trust boundary, explicit requirement, primary control and passing scenario. Unit tests assert contracts, integration tests assert HTTP/storage behavior, and browser tests verify normal functionality and structural/network invariants. The same secure app runs with CSP absent and restrictive CSP present; a separate fixed synthetic probe tests limited policy behavior. See [requirements](REQUIREMENTS_TRACEABILITY.md), [module contracts](../architecture/MODULE_CONTRACTS.md) and [threat model](../architecture/THREAT_MODEL.md).

## Prior observed results

Prior private main CI: Ubuntu 24.04, Node 24.24.0, npm 11.21.3, SQLite 3.54.1, Playwright 1.66.1, matching Chromium 161.0.8219.4 revision 1260.

| Suite | Expected | Passed | Failed | Skipped |
| --- | ---: | ---: | ---: | ---: |
| Unit | 7 | 7 | 0 | 0 |
| HTTP integration | 13 | 13 | 0 | 0 |
| Browser — primary case scenarios | 24 | 24 | 0 | 0 |
| Browser — strict CSP scenarios | 24 | 24 | 0 | 0 |
| Browser — functional | 6 | 6 | 0 | 0 |
| Browser — isolation/policy | 2 | 2 | 0 | 0 |
| **Total** | **76** | **76** | **0** | **0** |

18/18 requirements linked to passing scenarios; 24 case IDs each passed in both profiles (48 instances). Each of six case mechanisms had 4/4 selected scenarios per profile. These are finite test outcomes, not an attack-prevention rate.

## Independent portfolio verification

On 2027-01-01, [the post-merge main workflow](https://github.com/amoheric/xss-defense-lab/actions/runs/53215243484) succeeded for commit `c5033421745f89aef9863f61f07810930df44860`. The hosted job's structured summary reported PASS, 7/7 unit, 13/13 integration and 56/56 browser instances (76/76 total), zero failures or skips, no gate problems and all 24 scenario IDs in each profile. The runner used Ubuntu 24.04, Node 24.24.0, npm 11.21.3, SQLite 3.54.1, Playwright 1.66.1 and matching Chromium 161.0.8219.4 (revision 1260). The preceding [pull request workflow](https://github.com/amoheric/xss-defense-lab/actions/runs/53214399091) also passed. These executions reproduce the selected development baseline on this repository, not an independent third-party security assessment. The bounded JSON artifact has a 30-day retention policy; the logged summary and workflow result were reviewed, not the downloaded artifact archive.

## Engineering corrective actions

- Refined the text-fidelity contract after HTML normalized carriage returns and SQLite replaced unpaired Unicode surrogates.
- Corrected browser listener teardown and observed 56 passing browser instances on rerun.
- Corrected hosted report retention after Playwright cleared its output directory; evidence collection originally failed despite browser test success. Separate report directories and unchanged gate requirements enabled successful rerun.
- Fixed synthetic policy probe was blocked under restrictive CSP but not without it; this establishes only a limited policy effect.

## Reproducibility and validity

The original code, dependency graph, lockfile, tests and CI workflow are retained unmodified. Private run links, source-file locators, originals and historical logs are not included. The above aggregate was reviewed from private workflow summaries, not independent third-party testing. The portfolio workflow independently records the checked-out commit, environment and bounded results as described above.

No unsafe comparator or mutation-sensitivity experiment, exhaustive input testing, cross-browser or production assurance, OS egress isolation, compliance, or external penetration test is claimed. Timer tests use simulated time and resource invocation counts are inferred. See [security policy](../SECURITY.md).
