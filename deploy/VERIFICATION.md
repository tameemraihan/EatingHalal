# EatingHalal — Deployment Verification

_Owner: Taha Jahangiri (Deployment Manager). This document records an independent
verification that the deployment described in [SETUP.md](SETUP.md) and
[README.md](README.md) actually produces a working, publicly reachable application.
Fill in each `__________` as you perform the steps. Never record passwords, keys,
tokens, or environment-file contents here._

## 1. Verification environment

| Item | Value |
| --- | --- |
| Date verified | 2026-12-08 |
| Verified by | Taha Jahangiri |
| VM / host | Google Cloud e2-micro VM |
| OS | Debian GNU/Linux 13 (trixie) |
| Java version (`java -version`) | OpenJDK 21.0.13.1 |
| PostgreSQL version | 16.16 |
| Release commit (the `COMMIT` marker) | [`3bac78982b6315e32a9c6dcea64277d2ae7d9e50`](https://github.com/tameemraihan/EatingHalal/commit/3bac78982b6315e32a9c6dcea64277d2ae7d9e50) |

## 2. Steps performed

Follow [SETUP.md](SETUP.md) and the release flow in [README.md](README.md).
Record the outcome of each checkpoint.

- [ ] Runtime baseline tools present (`java`, `curl`, `flock`, `realpath`, `sha256sum`, `ss`, `systemctl`) — result: `__________`
- [x] PostgreSQL 16 installed and listening on loopback only — result: PostgreSQL 16.16 listens on `127.0.0.1:5432` and `[::1]:5432` only.
- [ ] Least-privilege role + database created; `SELECT current_user, current_database();` returns the expected values — result: `__________`
- [ ] Shared runtime directories created with the documented owners/modes — result: `__________`
- [ ] Protected `application.env` created (mode 0640, owned root:eatinghalal) — result: `__________`
- [x] Release artifact activated via `activate-release.sh` (checksum + COMMIT verified) — result: the successful [GitHub Actions run](https://github.com/tameemraihan/EatingHalal/actions/runs/48064561595) deployed commit `3bac78982b6315e32a9c6dcea64277d2ae7d9e50`, which matches the VM `COMMIT` marker.
- [ ] `eatinghalal.service` is active and owns port 8080 — result: `__________`
- [x] Local HTTP check returns success — result: `http://127.0.0.1:8080/` returned HTTP 200.
- [x] App reachable over HTTP/HTTPS from a browser; a core flow works (e.g. add to shopping list, refresh, item persists) — result: the public URL returned HTTP 200; an isolated test account completed shopping-list Create, Read, quantity Update to 3, Delete and Clear, then its test data was removed. A packaging-image OCR flow also reached ingredient review and a completed assessment.

## 3. Evidence

Attach or link screenshots / terminal transcripts proving the service came up and a
CRUD flow worked. (Store large captures under `docs/assets/` and link them here.)

- Evidence 1: [Successful CI/CD workflow run](https://github.com/tameemraihan/EatingHalal/actions/runs/48064561595) for deployed commit `3bac78982b6315e32a9c6dcea64277d2ae7d9e50`. Its backend job completed the "Remove RapidOCR executable-stack requirement" step, and its deployment job completed artifact transfer and activation.
- Evidence 2: VM checks confirmed `eatinghalal.service` active as the unprivileged `eatinghalal` user, local/public HTTP 200, and no RapidOCR executable-stack warning since the current service started. Browser verification confirmed OCR text extraction and the shopping-list CRUD flow.

## 4. Discrepancies found and documentation fixes

List anything where the real steps differed from what SETUP.md/README.md say
(missing prerequisite, wrong port, unclear command, etc.), and the doc change made.

| Discrepancy observed | Fix applied (commit / PR) |
| --- | --- |
| RapidOCR's bundled native library requested an executable stack on Debian 13, causing the JVM stack-guard warning and OCR processing failures. | [`fix(ocr): clear RapidOCR executable-stack flag`](https://github.com/tameemraihan/EatingHalal/commit/58a46a4be8d9b4f478ac5fe72dd9c4a099284eab) patches the packaged JAR in CI. The verified deployment completed OCR without the warning. |

## 5. Outcome

- Overall result: verified with fixes
- Follow-up YouTrack tickets opened: `__________`
