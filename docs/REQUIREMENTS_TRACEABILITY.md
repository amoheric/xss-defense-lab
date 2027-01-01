# Requirements and verification

The public snapshot retains 18 case requirements and 24 distinct scenario IDs. See [module contracts](../architecture/MODULE_CONTRACTS.md) for behavior.

| Module | Requirement | Primary control | Linked scenarios |
| --- | --- | --- | --- |
| XSS-001 | REQ-001-A | CTRL-001 | T-001-01 |
| XSS-001 | REQ-001-B | CTRL-001 | T-001-02, T-001-03 |
| XSS-001 | REQ-001-C | CTRL-001 | T-001-04 |
| XSS-002 | REQ-002-A | CTRL-002 | T-002-01, T-002-03 |
| XSS-002 | REQ-002-B | CTRL-002 | T-002-02, T-002-03 |
| XSS-002 | REQ-002-C | CTRL-002 | T-002-04 |
| XSS-003 | REQ-003-A | CTRL-003 | T-003-01 |
| XSS-003 | REQ-003-B | CTRL-003 | T-003-02, T-003-03 |
| XSS-003 | REQ-003-C | CTRL-003 | T-003-04 |
| XSS-004 | REQ-004-A | CTRL-004 | T-004-01 |
| XSS-004 | REQ-004-B | CTRL-004 | T-004-02, T-004-03 |
| XSS-004 | REQ-004-C | CTRL-004 | T-004-04 |
| XSS-005 | REQ-005-A | CTRL-005 | T-005-01 |
| XSS-005 | REQ-005-B | CTRL-005 | T-005-02, T-005-03 |
| XSS-005 | REQ-005-C | CTRL-005 | T-005-04 |
| XSS-006 | REQ-006-A | CTRL-006 | T-006-01, T-006-04 |
| XSS-006 | REQ-006-B | CTRL-006 | T-006-02, T-006-03 |
| XSS-006 | REQ-006-C | CTRL-006 | T-006-04 |

## Cross-cutting requirements

| Requirement | Contract | Tests |
| --- | --- | --- |
| REQ-LAB-01 | Loopback-only synthetic app, bounded storage/input, nonserved private paths and request guard | T-LAB-01A–E |
| REQ-LAB-02 | Same primary controls with and without CSP; separate fixed policy probe | T-LAB-02 |
| REQ-LAB-03 | Actual run identity, expected/observed outcomes and explicit failures/skips | T-LAB-03, CI evidence |

24 IDs in each profile produce 48 case instances. Six functional browser instances and two isolation/policy instances bring browser tests to 56; seven unit and thirteen integration tests produce 76 total. Passing traceability does not imply universal security or code coverage.
