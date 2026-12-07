# EatingHalal — Test Plan

_Owner: Taha Jahangiri (Test Manager). This plan documents the testing strategy for EatingHalal and maps every use case to its verifying scenarios._

## 1. Purpose and scope

This test plan defines how the EatingHalal team verifies that the application
meets its five documented use cases (UC01–UC05, see the
[SRS](SoftwareRequirementsSpecification.md)). It covers the backend Spring Boot
services, the persistence layer (PostgreSQL via Spring Data JPA), and the
behaviour-driven acceptance tests. It does **not** cover manual exploratory UI
testing or load/performance testing, which are out of scope for this course
project.

## 2. Test approach

The team uses **Behaviour-Driven Development (BDD)** with **Cucumber** and
Gherkin (`Given`/`When`/`Then`). Each use case has a `.feature` file whose
scenarios correspond to the paths in that use case's activity diagram
(happy path, alternative flows, and error flows). Step definitions live in
`backend/src/test/java/com/eatinghalal/steps/`.

Two suites are run:

| Suite | Location | Purpose |
| --- | --- | --- |
| Resetting suite | `backend/src/test/resources/features/` | Fast, isolated; database reset between scenarios. Covers UC01–UC05. |
| Persistent suite | `backend/src/test/resources/persistent-features/` | Runs against a real PostgreSQL database **without modifying it**, to prove persistence and read-only safety. |

Runners: `CucumberTest` (resetting) and `PersistentDatabaseCucumberIT` (persistent).
Helper scripts: `scripts/run-resetting-cucumber.sh`, `scripts/run-persistent-cucumber.sh`.

## 3. Use-case → scenario traceability matrix

| Use case | Feature file | Scenarios verifying it |
| --- | --- | --- |
| **UC01 Search for a product** | `features/uc01_search_product.feature` | Display matching products; Offer photo upload when no match; Start photo upload after unsuccessful search; Import external result when no local match; Keep full external catalogue on repeated search |
| **UC02 View halal status** | `features/uc02_view_halal_status.feature` | Display a stored assessment; Create and store an assessment when none exists; Do not present an unsupported assessment as confirmed |
| **UC03 Upload product photo** | `features/uc03_upload_product_photo.feature` | Extract canonical data from a valid photo; Reject an invalid image and accept a replacement; Request a clearer photo when text unreadable; Continue when optional details missing; Save complete image-derived product only on explicit request; Reject incomplete explicit save |
| **UC04 Manage stored assessments** | `features/uc04_manage_stored_halal_assessment_results.feature` | View a matching stored assessment; Show no results for unmatched criteria; Refine a stored-assessment search; Delete a stored assessment; Prevent unauthorised access; Prevent unauthorised deletion |
| **UC05 Manage shopping list** | `features/uc05_manage_shopping_list.feature` | View populated/empty list; Add product; Prevent duplicates; Remove product; Clear list; Update quantity; Reject invalid quantity; Second user cannot update another's list; Do not save a Haram-assessed product; Reject mutation without CSRF token |
| **Persistence & security** | `persistent-features/persistent_database.feature` | Search without importing; Inspect image input options; Produce a temporary assessment; Deny anonymous access to protected resources |

## 4. Entry and exit criteria

**Entry:** feature files reviewed against the use case/activity diagram; step
definitions implemented; PostgreSQL available for the persistent suite.

**Exit (per release to main):**
- Both Cucumber suites pass in CI (`.github/workflows/ci-cd.yml`).
- Every UC01–UC05 scenario above is green.
- No scenario is `@ignore`d without a tracked YouTrack ticket explaining why.

## 5. How to run the tests

~~~sh
# Resetting suite (isolated, fast)
./scripts/run-resetting-cucumber.sh

# Persistent suite (needs a running PostgreSQL; read-only)
./scripts/run-persistent-cucumber.sh
~~~

CI runs both automatically on every push to `main` before a release artifact is built.

## 6. Candidate edge cases to add (backlog)

These are gaps identified while compiling this plan — each should become a new
scenario + a YouTrack ticket:

- **UC01:** search term with leading/trailing whitespace and mixed case returns the same match.
- **UC03:** reject an unsupported image format (e.g. `.bmp`/`.gif`) with a clear message.
- **UC05:** adding a product when the list is at an upper bound (if a cap exists) behaves predictably.
- **Security (persistent):** an authenticated user cannot read another user's stored assessment by guessing its id.

## 7. Risks

- OCR extraction (UC03) depends on image quality; scenarios use controlled fixtures, so real-world photos may behave differently.
- Halal verdicts depend on aggregated external data; tests use synthetic data to avoid presenting misleading real certifications.
