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

