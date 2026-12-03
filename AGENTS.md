# AGENTS.md — EatingHalal Project Instructions

This file tells AI agents how to work in this repository. When the user names a task, apply only the rules for that task scope in addition to the project-wide context below.

---

## Project Overview

**EatingHalal** is a web application that helps users determine whether packaged food products comply with Islamic dietary guidelines.

**Repository structure:**
- `README.md` — front door: project description, repo map, tech stack, links
- `docs/SoftwareRequirementsSpecification.md` — full SRS
- `docs/use-cases/` — use case specifications (UC01–UC05 documented, UC06–UC08 later phase)
- `docs/assets/images/` — rendered PNG diagrams
- `docs/assets/plantuml-code/` — PlantUML diagram sources
- `backend/` — Java Spring Boot backend
- `frontend/` — React UI and browser verification
- `docs/architecture/SoftwareArchitectureDocument.md` — architecture and implementation limits
- `docs/setup/` — installation and local setup guides
- `docs/submissions/week-XX/` — material specific to each weekly submission
- `backend/src/test/resources/features/` — Cucumber feature files

**Technology stack:**
- Backend: Java 17, Spring Boot, PostgreSQL
- Frontend: ReactJS (frontend/)
- Testing: Cucumber, JUnit, RestAssured
- Local database: Docker Compose or native PostgreSQL helper
- CI/CD: GitHub Actions checks and artifact deployment prepared; hosted execution and server activation not yet verified
- Project management: YouTrack

**Version control:** Git is the sole version tracker. No manual version numbers, dates, or revision history tables belong in any document.

---

## Review Before Publishing Changes

For implementation and cleanup tasks, keep changes local and present a summary of the scope, changed files, validation and outstanding work before committing, pushing or creating/updating a PR. Give the user an opportunity to review and reject the changes. A broad request to complete deliverables does not authorize publishing them. Proceed with commit/push/PR actions when the user explicitly requests them for the reviewed changes.

## Task: Write Use Case Documentation

Triggered by: "execute task: Write Use Case Documentation"

### File location and naming

- Place the file at `docs/use-cases/UC<NN>-<kebab-case-name>.md`
- PlantUML source at `docs/assets/plantuml-code/UC<NN>-<kebab-case-name>.puml`
- Rendered PNG at `docs/assets/images/UC<NN>-<kebab-case-name>.png`
- Cucumber feature file stays at `backend/src/test/resources/features/uc<nn>_<snake_case_name>.feature`

### Document structure

Use exactly this section order:

```
# Use-Case Specification: <Use Case Name>

## Table of Contents
...

## 1. Brief Description
<brief description>

**Primary actor:** ...<br>
**Supporting actors:** ...<br>
**Trigger:** ...

## 2. Flow of Events

### 2.1 Basic Flow
...

### 2.2 Alternative Flows

#### 2.2.1 ...
...

### Activity Diagram

![Activity Diagram](../assets/images/UC<NN>-<name>.png)

[PlantUML source](../assets/plantuml-code/UC<NN>-<name>.puml) | [Cucumber feature](../../backend/src/test/resources/features/uc<nn>_<name>.feature)

## 3. Special Requirements
...

## 4. Preconditions
...

## 5. Postconditions
...

## 6. Extension Points
...
```

### What to never include

- No `# EatingHalal` top heading
- No `**Document identifier:**`, `**Version:**`, `**Date:**` header block
- No `## Revision History` section or table
- No `## 1. Use-Case Name` wrapper section — the name is the `# h1` title

### Hyperlinking rules — no exceptions

Every reference to any document, section, step, flow, or abbreviation that has a target must be a hyperlink. This means:

- Every mention of another UC (e.g. UC03) links to its `.md` file — every single occurrence, not just the first
- Every "step N of the basic flow" links to `#21-basic-flow`
- Every "alternative flow 2.2.X" links to its heading anchor
- Every "step N of alternative flow 2.2.X" links to that flow's heading anchor
- The Cucumber feature file is linked in the Activity Diagram block
- The PlantUML source is linked in the Activity Diagram block
- Extension points that name other UCs link to those UC files

### Activity diagram

- The diagram block sits after section 2.2 (end of all alternative flows), before section 3
- The heading is `### Activity Diagram` (a subsection of section 2)
- It is listed in the Table of Contents under section 2

### Cross-referencing the SRS

- The SRS `docs/SoftwareRequirementsSpecification.md` links to each UC specification from sections 3.1.1–3.1.N
- After creating a new UC doc, update the SRS section for that UC to point to the new file
- Add the UC to the use case table in SRS section 2.2 with a hyperlink

---

## Task: Documentation Quality Check

Triggered by: "execute task: Documentation Quality Check"

Run through every item below. Report each as pass or fail with the exact file and line where a failure occurs.

### Structure checks

- [ ] Every UC file follows the section order: Brief Description → Flow of Events (Basic → Alternative → Activity Diagram) → Special Requirements → Preconditions → Postconditions → Extension Points
- [ ] No UC file contains a `## Revision History` section, version header, or date header
- [ ] No UC file contains a `## 1. Use-Case Name` wrapper heading
- [ ] The `### Activity Diagram` subsection exists in every UC file and is listed in its Table of Contents
- [ ] The UC filename matches the pattern `UC<NN>-<kebab-case-name>.md`

### Asset checks

- [ ] Every UC has a corresponding `.puml` in `docs/assets/plantuml-code/` with the matching base name
- [ ] Every UC has a corresponding `.png` in `docs/assets/images/` with the matching base name
- [ ] The SRS use case diagram assets are named `SoftwareRequirementsSpecification-UseCases.puml` and `SoftwareRequirementsSpecification-UseCases.png`
- [ ] No asset files remain in old locations (`docs/EatingHalal_UseCases.puml`, `docs/use-cases/activity-diagrams/`, `docs/use-cases/rup/`)

### Hyperlink checks — zero tolerance

- [ ] Every mention of a UC identifier (e.g. UC01, UC03) in running text is a hyperlink — every occurrence, not just the first
- [ ] Every "step N of the basic flow" reference is a hyperlink to `#21-basic-flow`
- [ ] Every "alternative flow 2.2.X" reference is a hyperlink to that flow's anchor
- [ ] Every UC file's Activity Diagram block links to both the `.puml` source and the Cucumber feature file
- [ ] The SRS image reference for the use case diagram points to `./assets/images/SoftwareRequirementsSpecification-UseCases.png`
- [ ] The SRS PlantUML reference points to `./assets/plantuml-code/SoftwareRequirementsSpecification-UseCases.puml`
- [ ] Every UC mentioned in the SRS use case table (section 2.2) that has a spec file is hyperlinked
- [ ] Every UC mentioned in the SRS functionality section (3.1.x) links to its spec file
- [ ] The SRS section 1.5 references to "Use Case Diagram", "third chapter", and "final chapter" are hyperlinks
- [ ] The `docs/use-cases/README.md` UC table links to every documented UC spec file

### Consistency checks

- [ ] UC identifiers and names in the SRS table match the actual filenames and `# h1` titles of the UC files
- [ ] The Cucumber feature file path linked in each UC doc actually exists in the repository
- [ ] The PlantUML source path linked in each UC doc actually exists in the repository
- [ ] The PNG path linked in each UC doc actually exists in the repository

---

## Task: Backend Development

Triggered by: "execute task: Backend Development"

### Stack and conventions

- Java 17, Spring Boot 3.x, Maven
- RESTful API, JSON responses
- PostgreSQL for persistence
- Follow clean code standards: clear naming by function, no abbreviations in identifiers

### Testing conventions

- BDD tests use Cucumber 7.x with Gherkin feature files in `backend/src/test/resources/features/`
- Feature files are named `uc<nn>_<snake_case_name>.feature` and tagged `@uc<nn>`
- Step definitions live in `backend/src/test/java/com/eatinghalal/steps/`
- Unit and integration tests use JUnit 5
- Use RestAssured for API-level integration tests
- Do not mock the database in integration tests

### Feature file naming

Feature files must correspond to a documented use case. The feature file name must match the UC doc base name in snake_case: e.g. `UC01-search-product.md` → `uc01_search_product.feature`.

### Before marking backend work done

- All Cucumber scenarios for the affected UC must pass
- No compilation errors or test failures introduced in unrelated UCs

---

## Task: Public Deployment and CI/CD

Triggered by: "execute task: Public Deployment and CI/CD"

### Current deployment baseline

- A manual classroom-demo deployment has been verified on a Google Cloud Always Free `e2-micro` VM named `eatinghalal-web` in `us-central1`.
- The VM uses Debian, Java 21 (compatible with this Java 17-targeted application), Node.js 20, Docker, Docker Compose and PostgreSQL 16 from `compose.yml`.
- PostgreSQL is bound to `127.0.0.1:5432`; it must never be exposed publicly.
- The application is built by running `npm --prefix frontend ci`, `npm --prefix frontend run build`, copying `frontend/dist/` to `backend/src/main/resources/static/`, then packaging/running the Spring Boot JAR with `SPRING_PROFILES_ACTIVE=demo`.
- The database password exists only in the VM's ignored `.env` file. It must never be committed, logged, added to GitHub Actions secrets, or included in screenshots.
- The current public demo uses synthetic fixtures and known demo credentials. It is suitable only for coursework demonstration, never for real users or real data.

### Goal

Turn the verified manual deployment into a repeatable, reviewed deployment process, then add CI/CD. Do not claim that automated deployment exists until a successful end-to-end workflow run has been verified.

### Required implementation order

1. **Stabilise the VM runtime**
   - Create a systemd service for the Spring Boot application so it survives SSH disconnects and VM restarts.
   - Start PostgreSQL through Compose before the application starts.
   - Use an explicit Java memory limit appropriate for the 1 GB VM.
   - Keep the service configuration and VM `.env` file outside Git; document their required values without recording secrets.

2. **Add a versioned deployment script**
   - Build the combined frontend/backend JAR on GitHub-hosted runners. Add a versioned activation helper under deploy/ that validates the uploaded commit marker and checksum, switches the release and restarts systemd. The VM receives compiled artifacts; it must not fetch or build the repository.
   - The script must fail on errors and must not print secret values.
   - Validate the helper manually on the VM with a checked compiled artifact before enabling automated deployment.

3. **Add continuous integration**
   - Add a GitHub Actions workflow that runs on pull requests and pushes.
   - It must lint/test/build the frontend, run backend Maven verify with real PostgreSQL, and package the checked frontend into the backend JAR. Upload the JAR, commit marker and checksum as one application-release artifact.
   - Use the project-supported Java and Node versions; do not replace real PostgreSQL integration tests with mocks.

4. **Add continuous deployment only after CI passes**
   - Deploy only from the approved default branch after successful checks.
   - Prefer a dedicated, least-privilege deployment user and SSH key rather than a personal Cloud Console session.
   - Store only connection information in GitHub repository secrets: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_PRIVATE_KEY`, and a verified `DEPLOY_KNOWN_HOSTS` value.
   - Do not store `DATABASE_PASSWORD` in GitHub. It remains in the VM `.env` file.
   - The workflow must download the artifact from its own successful run, transfer it by SCP over SSH and invoke the root-owned, manually tested activation helper. Keep builds on GitHub; the VM needs no gh, Git checkout, Node, npm, Maven, JDK or Actions runner.

5. **Verify and document**
   - Confirm that the public application returns HTTP 200 and that the shopping-list CRUD flow works after an automated deployment.
   - Record the successful workflow link, deployed commit and HTTP/API results. Use screenshots or browser launches only if the user explicitly requests them.
   - Update `README.md`, the Software Architecture Document, and setup/deployment documentation to distinguish verified capabilities from planned work.

### Security and publication constraints

- Do not commit `.env`, private keys, passwords, access tokens, external IPs that the team does not intend to publish, or Cloud billing information.
- Keep PostgreSQL private to the VM. Public access should be limited to the web application port until a reverse proxy, domain and HTTPS are configured.
- Before publishing implementation changes, present the changed files, validation performed, remaining limitations and planned public-facing URL to the user for review. Commit, push or create a PR only after explicit approval.

---

## Task: Setup GitHub Actions Deployment

Triggered by: "execute task: Setup GitHub Actions Deployment" or "setup gh action to deploy to server"

### Objective and existing artifacts

Complete the prepared configuration so an approved push to the default branch runs the frontend/backend checks and deploys the exact checked commit to the user's server. Use a single shared runtime directory that normal SSH accounts can inspect and authorized operators can update by uploading and activating checked artifacts. Keep the server lightweight; builds run on GitHub. Do not claim completion until a successful GitHub Actions deployment and public application verification have been observed.

Read these files first and extend the existing implementation:

- [GitHub Actions workflow](.github/workflows/ci-cd.yml)
- [Artifact activation helper](deploy/activate-release.sh)
- [Deployment script tests](scripts/tests/test_deployment.py)
- [Setup and activation guide](deploy/SETUP.md)
- [Architecture document](docs/architecture/SoftwareArchitectureDocument.md)

Apply the runtime, database, secret-handling and publication constraints from [Public Deployment and CI/CD](#task-public-deployment-and-cicd). The workflow is prepared with deployment disabled. Do not replace it with an unrelated pipeline or redevelop the UI.

### Discover access before changing the server

1. Use the server address supplied with the task. Keep it in DEPLOY_HOST rather than committing it to project files unless publication was explicitly requested.
2. Check available GitHub and SSH authentication without printing tokens or private keys. If essential access is missing, ask only for the missing access or authentication step; never ask the user to paste secrets into chat. Continue independent local preparation while waiting.
3. Confirm the actual Linux username used by the user's normal SSH session, the existing runtime/source locations, current service/process, Java and SSH/Docker versions, and PostgreSQL Compose project and volume names. Google Cloud SSH accounts can have different home directories; do not assume that a newly selected account owns the existing deployment.
4. Inspect only selected non-secret runtime fields. Do not dump environment files, a resolved Compose configuration or complete container inspection output that may contain passwords.

### One runtime accessible across SSH accounts

- Prefer /opt/eatinghalal as the canonical shared runtime, or another approved root-owned location. DEPLOY_PATH must match the units and sudoers. Every operator and automation session must use the same runtime directory; no Git checkout is required there.
- Make release files readable and directories traversable by normal SSH users. Use a setgid incoming directory and an operator group containing the user's normal SSH account and dedicated deployment account. Protect release directories, activation code, unit files and .env from deployment-account writes. Update source in development checkouts and GitHub, not on the VM.
- Give ordinary SSH users access to the project without making it globally writable. Do not use chmod 777. The ignored .env file, private keys and PostgreSQL data remain private to the accounts that require them.
- If migrating an existing home-directory deployment, preserve source edits, runtime secrets and application data. Verify the shared runtime and the user's normal-account access before retiring the old deployment. Do not create parallel deployments that the user cannot find or maintain.
- Preserve the existing Compose project and volume identity when changing directory. Moving a checkout must not silently select a new empty PostgreSQL volume.

### Complete runtime and GitHub configuration

1. Install the documented database and application systemd services on the VM, outside Git. Start Compose PostgreSQL before the application, keep 5432 bound to loopback, apply explicit memory limits suitable for the VM, and verify service restart behavior. Keep runtime configuration and secrets outside Git.
2. Use a dedicated deployment SSH key and least-privilege access. Restrict privileged access to the root-owned activation helper for the configured runtime path; the helper controls eatinghalal.service and Java runs as an unprivileged user. Keep the Docker configuration executed by the root-owned database service outside the deployment account's write access.
3. Verify the server's SSH host-key fingerprint through trusted access. Do not treat an unverified ssh-keyscan result as sufficient identity verification.
4. Configure only these GitHub connection secrets: DEPLOY_HOST, DEPLOY_USER, DEPLOY_SSH_PRIVATE_KEY and DEPLOY_KNOWN_HOSTS. Configure DEPLOY_PATH as a repository variable. DATABASE_PASSWORD and OPENAI_API_KEY stay in the VM's ignored .env file.
5. Configure the production Actions environment and default-branch protection. Require frontend, backend and deployment-script checks before merging. The workflow uses main; if the approved default branch differs, update its deploy condition and main-ref check consistently.
6. Keep DEPLOY_ENABLED absent or false until CI has passed and artifact activation has been manually verified on the VM for the checked commit. Confirm corrupt or mismatched artifacts are rejected before switching and failed startup/health checks restore the prior JAR. Do not assume that JAR rollback reverses database migrations.
7. After those prerequisites pass, set DEPLOY_ENABLED=true and verify deployment through an explicitly approved push to the default branch. The current workflow's manual dispatch runs checks only; it does not exercise the deploy job.

### Required checks and completion evidence

- Run frontend lint, the dependency-advisory check, component/API workflow tests and production build. Run backend Maven verify with real isolated PostgreSQL, plus deployment-script syntax and failure-path tests. Use the versions declared by the workflow.
- Verify a successful hosted Actions run, the actual deploy job, the deployed commit SHA, public HTTP 200 and shopping-list Create, Read, quantity Update, Delete and Clear. Use an isolated test account and clean up only records created by the verification; preserve existing users' lists and product data.
- Verify that the user's normal SSH account can inspect the shared runtime, upload through the operator group, use authorized activation access and inspect service status. Confirm the VM runs no build jobs or GitHub runner. Confirm PostgreSQL remains private and the application survives SSH disconnection and a service restart. Verify VM reboot behavior only when it will not interrupt unrelated workloads and the user has authorized the reboot.
- Use HTTP/API checks, filesystem permissions and text workflow/service logs for evidence. Do not launch local browsers or generate/inspect screenshots unless the user explicitly requests them.
- Update README, architecture and setup documentation with the actual shared path, operating procedure, verified results and remaining limitations, excluding secrets and unapproved public infrastructure identifiers. Distinguish prepared files from verified automation.
- Before any necessary commit, push, merge or PR, present the changed files, validation, remaining limitations and planned public URL for review. Obtain explicit publication approval for those reviewed changes unless it was already granted. Ordinary preparation and verification do not require repeated confirmation.
- Finish with the verified workflow/run link, deployed commit, public application URL and shared runtime path. If authentication or an external dependency still prevents completion, report the precise remaining step without calling deployment verified.

---

## Task: Write Blog Post

Triggered by: "execute task: Write Blog Post"

### What this task does

Drafts a new EatingHalal blog post in the same tone and structure as the existing posts at https://eatinghalal2.wordpress.com. The post documents what the team did this week, grounded in both what changed in the repository and what was covered in class.

### Step 1 — gather context from git

Before asking any questions, read the repository to understand what changed since the last post:

- Run `git log --oneline` to identify recent commits
- Run `git diff <last-post-commit>..HEAD --name-only` to list changed files
- Read any new or significantly modified files (new UC specs, feature files, diagrams, SRS changes)
- Summarise internally: what was built, what was restructured, what was added

### Step 2 — ask the user these questions

Ask all questions in one message. Do not proceed to drafting until all are answered.

1. **Class topic:** What was the class about this week? (e.g. "UML use case diagrams", "RUP phases", "Scrum and agile")
2. **Lecture material:** Is there any lecture material, slide deck, or resource to link or reference in the post?
3. **Connection to class:** How did what you did in the project this week connect to what you learned in class? What drove the specific decisions made?
4. **Challenges:** Was anything unexpectedly hard, or did anything not go as planned?
5. **Decisions made:** Were there any design or process decisions worth explaining (e.g. why a certain structure was chosen, why something was dropped)?
6. **What's next:** What is the team working on next?
7. **Anything else:** Is there anything else worth mentioning — feedback received, tools tried, team dynamics?

### Step 3 — draft the post

Use the answers and the git context to write the post. Follow these rules:

**Structure** (based on existing posts):

```
## <N>. <Post Title>

<Intro paragraph: which RUP phase the team is in, what this week was about — 2–3 sentences>

## <Major topic 1>
<1–3 paragraphs. If covering multiple items (e.g. one per UC), use H3 subsections>

### <Subtopic if needed>
<Embed diagram or image if one exists for this topic. One sentence of context is enough — let the visual do the work>
...

## <Major topic 2>
...

## Feedback from Last Week
<Address any comments or feedback from the previous blog post. If none, omit this section>

## What's Next
<1 paragraph on what the team is working on next>

---
*AI declaration*
```

**Section naming guidance:**
- Use one H2 section per major work area (e.g. "Restructuring the Documentation", "Writing UC05", "Use Case Diagram Improvements")
- Use H3 subsections within a section when detailing multiple items of the same type (e.g. one H3 per UC worked on)
- "Feedback from Last Week" is always its own H2 if there is feedback to address
- "What's Next" is always the final H2 before the declaration

**Visuals — embed where relevant:**
- Embed rendered PNG diagrams (activity diagrams, use case diagram) directly in the post using markdown image syntax
- Use the GitHub raw URL of the PNG from `docs/assets/images/` for the image src
- Place the image immediately after the sentence that introduces the topic it illustrates
- One short sentence of context is sufficient — do not describe what is already visible in the diagram
- Prefer showing over telling: if a diagram exists for what is being discussed, embed it; do not describe it in prose instead

**Tone:**
- Technical, team-focused, relatively formal — consistent with existing posts
- Write as "the team" / "we", not as an individual
- Explain decisions and reasoning, not just what was done

**Links:**
- Link to specific GitHub files or commits where relevant
- Link to the blog, YouTrack board, or other referenced resources
- Link to any lecture material the user provided

**AI declaration** (always include at the end):
> *This post was drafted with the assistance of an AI language model. All project decisions, implementations, and content reflect the authentic work of the EatingHalal team. The team reviewed and is responsible for all published content.*

**Length:** Consistent with existing posts — substantive but not padded. Roughly 400–700 words excluding the declaration.

### What not to do

- Do not invent decisions or technical details not confirmed by the user or visible in git
- Do not mention specific commit hashes or internal file paths in the post body unless directly relevant to the reader
- Do not pad the post with generic filler about software engineering
