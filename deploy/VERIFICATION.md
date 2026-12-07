# EatingHalal — Deployment Verification

_Owner: Taha Jahangiri (Deployment Manager). This document records an independent
verification that the deployment described in [SETUP.md](SETUP.md) and
[README.md](README.md) actually produces a working, publicly reachable application.
Fill in each `__________` as you perform the steps. Never record passwords, keys,
tokens, or environment-file contents here._

## 1. Verification environment

| Item | Value |
| --- | --- |
| Date verified | `__________` |
| Verified by | Taha Jahangiri |
| VM / host | `__________` (e.g. Google Cloud e2-micro) |
| OS | `__________` (e.g. Debian 13) |
| Java version (`java -version`) | `__________` |
| PostgreSQL version | `__________` (expected: 16) |
| Release commit (the `COMMIT` marker) | `__________` |

## 2. Steps performed

Follow [SETUP.md](SETUP.md) and the release flow in [README.md](README.md).
Record the outcome of each checkpoint.

- [ ] Runtime baseline tools present (`java`, `curl`, `flock`, `realpath`, `sha256sum`, `ss`, `systemctl`) — result: `__________`
- [ ] PostgreSQL 16 installed and listening on loopback only — result: `__________`
- [ ] Least-privilege role + database created; `SELECT current_user, current_database();` returns the expected values — result: `__________`
- [ ] Shared runtime directories created with the documented owners/modes — result: `__________`
- [ ] Protected `application.env` created (mode 0640, owned root:eatinghalal) — result: `__________`
- [ ] Release artifact activated via `activate-release.sh` (checksum + COMMIT verified) — result: `__________`
- [ ] `eatinghalal.service` is active and owns port 8080 — result: `__________`
- [ ] Local HTTP check returns success — result: `__________`
- [ ] App reachable over HTTP/HTTPS from a browser; a core flow works (e.g. add to shopping list, refresh, item persists) — result: `__________`

## 3. Evidence

Attach or link screenshots / terminal transcripts proving the service came up and a
CRUD flow worked. (Store large captures under `docs/assets/` and link them here.)

- Evidence 1: `__________`
- Evidence 2: `__________`

## 4. Discrepancies found and documentation fixes

List anything where the real steps differed from what SETUP.md/README.md say
(missing prerequisite, wrong port, unclear command, etc.), and the doc change made.

| Discrepancy observed | Fix applied (commit / PR) |
| --- | --- |
| `__________` | `__________` |

## 5. Outcome

- Overall result: `__________` (verified working / verified with fixes / blocked)
- Follow-up YouTrack tickets opened: `__________`
