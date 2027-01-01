# Module and interface contracts

**Approved original application contracts.** See the [requirements matrix](../docs/REQUIREMENTS_TRACEABILITY.md) and [technical evaluation](../docs/TECHNICAL_EVALUATION.md). All pages use one loopback origin; no accounts or secret credentials.

## Shared contract

- HTTP runtime binds exclusively to 127.0.0.1, default port 3000; a test-owned ephemeral port is allowed. Only the exact configured Host (127.0.0.1 and port) accepted; no proxy trust or wildcard binds.
- Server validates a single scalar per known query name, rejects duplicates, unexpected shapes and malformed percent/UTF-8 encodings; decode once, not repeatedly. Browser fragments decoded once using guarded decoding; malformed input fails closed. No raw inputs in error messages.
- UTF-8 text and JSON responses use explicit content types; generic fixed errors: 400 invalid request, 403 wrong origin, 404 unknown path, 413 size limit, 415 unsupported media type, 500 internal error (no stack or raw input). Duplicate query keys rejected; POST JSON body limited to 8 KiB with exact shape. No sensitive data logging.
- Text length below is JavaScript UTF-16 code units. Search and message content retain accepted string exactly; embedded NUL and unpaired UTF-16 surrogates rejected. Catalog query additionally rejects carriage return because HTML parsing normalizes it; messages retain accepted CR/LF text through JSON, SQLite and DOM text rendering. These are verified text-fidelity refinements. Use text node/escaped interpolation, never raw input in HTML templates, event attributes, URL or style context. No client-provided filename or script content.
- All state-changing API requests require expected JSON content type and exact same-origin Origin header; absent or wrong Origin rejected. No CORS allowance. No cookies or accounts. No GET mutation. Explicit local reset only through CLI/test repository, not a public HTTP endpoint.

## XSS-001 — catalog search

| Interface | Contract |
| --- | --- |
| GET /lab/search | Optional q; missing/empty means display complete fixture; 0–120 code units, no carriage return or unpaired surrogate, accepted text shown verbatim; invalid returns fixed 400 |
| Fixture | Ordered records: P01 Notebook, P02 Pencil, P03 Desk Lamp, P04 Sketchbook; fixed IDs and names |
| Match | Case-insensitive literal substring in name, no regex or query language; preserve fixture order; exact query text displayed |
| Control | Fixed EJS template; escaped text output for user input only in HTML text node, no raw interpolation; no input-driven attributes |
| Requirements | REQ-001-A/B/C |

## XSS-002 — message board

| Interface | Contract |
| --- | --- |
| GET /lab/messages | Fixed shell; client fetches and renders JSON via fixed elements and textContent |
| GET /api/messages | 200 JSON object with messages array in ascending numeric id order |
| POST /api/messages | JSON object with sole key text, non-whitespace well-formed string 1–1000 code units; accepted text preserved; status 201 with created record; invalid 400, storage count limit 409 |
| Record | id (positive generated integer), text (plain string). No user IDs, timestamps, credentials or personal data required |
| Storage | SQLite messages(id INTEGER PRIMARY KEY, text TEXT NOT NULL); bound parameters (select/insert), maximum 100 messages, single-process synchronous transaction for count + insert; clear via explicit local reset |
| Control | Revalidate record shape before rendering; fixed DOM nodes, textContent only; no rich text; do not treat persisted data as trusted |
| Requirements | REQ-002-A/B/C |

Database file: data/lab.sqlite, excluded from Git and served paths; test app uses isolated temp files or in-memory DB. Reset acts only on designated application storage; no arbitrary path input. See README for reset and cleanup. Schema does not imply enforcement of all application constraints; repository validates writes and checks capacity in transaction.

## XSS-003 — gallery

| Interface | Contract |
| --- | --- |
| GET /lab/gallery | Client fragment optional; empty defaults to atlas, exact IDs atlas, orbit, horizon; decode once; invalid/malformed selector shows error and clears image/selection |
| Mapping | atlas → /assets/gallery/atlas.png and Atlas; orbit → /assets/gallery/orbit.png and Orbit; horizon → /assets/gallery/horizon.png and Horizon |
| Control | Fixed Map or own-key checked mapping; exact lookup, no raw string concatenation, assign fixed local image path/alt; handle hash changes |
| Requirements | REQ-003-A/B/C |

The three locally authored geometric images are illustrative, not copied from coursework. The default applies only to missing/empty fragment, not an unknown value.

## XSS-004 — countdown timer

| Interface | Contract |
| --- | --- |
| GET /lab/timer | Optional seconds; omitted defaults to 3, exact canonical decimal integer 1–60; empty, malformed, leading zero, sign, whitespace, non-integer or out of range returns fixed 400; no timer starts |
| Transfer | Only validated integer converted to a trusted numeric data attribute (fixed attribute name) and read/checked by fixed external script |
| Behavior | Start explicit action, one completion after chosen duration; ignore duplicate starts while active; permit start again after completion; no wall-clock precision claim |
| Control | Fixed event listener and function callbacks; no inline event attributes or evaluation of strings |
| Requirements | REQ-004-A/B/C |

## XSS-005 — onboarding navigation

| Interface | Contract |
| --- | --- |
| GET /lab/navigation | Optional next; omission selects overview; exact IDs overview or review; empty/unknown/ambiguous values rejected with no actionable destination |
| Map | overview → /lab/navigation/overview; review → /lab/navigation/review; both static local screens, no authorization or signup |
| Control | Resolve finite own entries; only fixed paths passed to link attribute. No arbitrary redirect or URL input; valid user activation navigates |
| Requirements | REQ-005-A/B/C |

## XSS-006 — executable resource selector

| Interface | Contract |
| --- | --- |
| GET /lab/resources | Optional fragment; missing/empty defaults to clock; exact IDs clock or status; unknown/malformed rejected before loader invocation |
| Manifest | clock → literal local module import of clock.js; status → literal local module import of status.js; fixed code exports activate(container) that displays synthetic Clock ready / Status ready marker |
| Lifecycle | Selection change activates only latest accepted ID; explicit repeat selection replaces current display, no duplicate effects; discard stale asynchronous completions by sequence token; no timers or network calls in gadget modules |
| Control | Constant import closures (not input-derived import paths), same-origin packaged modules only; validate before invocation; no dynamic URL loading |
| Requirements | REQ-006-A/B/C |

## Contract approval

These identifiers, catalog items, limits, error codes, lifecycle decisions and loopback port are approved original design choices, not historical game behavior. Changes must update requirement and verification records.
