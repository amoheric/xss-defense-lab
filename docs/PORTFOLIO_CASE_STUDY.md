# Portfolio case study

**Eric Amoh Adjei — independent application-security engineering project**

## Problem

Educational XSS investigations establish mechanisms, but professional engineering requires translating them into explicit defensive controls and verification.

## Approach

I adapted six CSC442 investigations into an original TypeScript, Express and SQLite local lab, with trust boundaries, threat model, finite input contracts, selected regression scenarios and pinned GitHub Actions. The project was developed with AI assistance and reviewed incrementally by the owner. Each original workflow makes untrusted data separate from executable behavior.

## Results

- Six original modules and 18 traceable requirements.
- 24 distinct security scenarios in each of two profiles.
- The private development baseline and the new repository's [post-merge CI run](https://github.com/amoheric/xss-defense-lab/actions/runs/53215243484) each passed 76 of 76 selected test instances, including 56 browser tests with matching Chromium.
- Text fidelity, browser teardown and evidence-directory failures diagnosed, corrected and recorded.

See [technical evaluation](TECHNICAL_EVALUATION.md), [requirements](REQUIREMENTS_TRACEABILITY.md) and [architecture](../architecture/SYSTEM_ARCHITECTURE.md). This is a bounded engineering evaluation, not production security certification.

**Skills:** TypeScript, Node.js, Express, SQLite, secure coding, threat modeling, test automation, Playwright, Vitest, GitHub Actions, root-cause analysis, technical writing.

**Resume-ready summary:** Developed an original six-module local secure coding lab based on academic XSS investigations, with 18 traceable requirements and 76 passing regression instances on both the development baseline and this portfolio repository; recorded limitations and corrective actions.

The source-only snapshot excludes private coursework and internal development history.
