# EatingHalal deployment

Start with [SETUP.md](SETUP.md) for the complete one-time setup, SSH key instructions, GitHub settings and activation checklist.

The server receives compiled artifacts. It does not fetch or build the repository. **Do not install gh, Node, npm, Maven, a JDK or a GitHub Actions runner on the VM for this deployment.** Java 17 or newer is sufficient; the existing Java 21 runtime can be retained.

## How a release reaches the server

~~~mermaid
flowchart LR
  A[Approved push to main] --> B[GitHub: frontend lint, tests and build]
  B --> C[GitHub: backend tests and combined JAR]
  C --> D[application-release artifact]
  D --> E[SCP over SSH to shared VM directory]
  E --> F[Verify commit and checksum]
  F --> G[Switch release and restart systemd]
~~~

1. The [workflow](../.github/workflows/ci-cd.yml) runs frontend lint, dependency checks and tests, then builds React on a GitHub-hosted runner.
2. The backend job downloads that frontend build into the backend's static resources. Maven runs the backend tests against isolated real PostgreSQL and packages a runnable Spring Boot JAR containing **both the backend and frontend**.
3. GitHub stores the application-release artifact with three files:

   | File | Purpose |
   | --- | --- |
   | application.jar | Runnable application, including the built React files |
   | COMMIT | Exact source commit checked by this workflow run |
   | SHA256SUMS | Checksum of application.jar |

4. After all check jobs succeed, an enabled main-branch deploy job downloads the artifact from the **same workflow run**. It refuses a superseded main commit, verifies the marker and checksum, and uploads the three files using SCP over SSH.
5. The server's root-owned [activation helper](activate-release.sh) validates a private copy, switches the current release and restarts eatinghalal.service. Java runs as an unprivileged application user.
6. The helper checks that the service owns port 8080 and returns a successful local HTTP response. Failed activation restores the prior release when available. Successful activation retains the current and previous JAR releases.

The VM does not need a GitHub token or repository checkout. The private deployment key stays in a GitHub secret; only its public key is installed on the VM. Application passwords and OpenAI configuration remain in the server's private .env file and are never included in the release artifact.

## Lightweight shared runtime

The default DEPLOY_PATH is /opt/eatinghalal:

~~~text
/opt/eatinghalal/
├── .env                         private runtime values, root-owned 0600
├── incoming/<commit>/           files uploaded through SSH
├── releases/<commit>-<digest>/  validated, immutable release files
├── current -> releases/...      application currently selected by systemd
└── previous -> releases/...     prior distinct successful release
~~~

Normal SSH users can traverse the shared directory and read release files. Authorized operators and the deployment account can upload through a Unix group and activate through a narrowly scoped sudo command. The source code remains in GitHub and development checkouts; edit it there, then let CI produce a new release.

| Location | Tools/work performed there |
| --- | --- |
| GitHub-hosted runner | Git checkout, Node/npm, Java JDK/Maven, frontend/backend tests, packaging |
| VM | Headless Java runtime, Docker/Compose PostgreSQL, systemd, OpenSSH, Bash, curl, GNU coreutils, flock and ss |
| Your computer | SSH key generation, one-time helper upload and GitHub settings through the website; gh is optional |

The helper streams file copies and checksums and never runs npm, Maven, Git or a compiler. Failed uploads may remain in incoming for inspection; remove abandoned upload directories after review to reclaim disk. JAR rollback does not reverse database migrations.

## Current status

These artifacts are prepared locally. Server installation, GitHub connection settings, a successful hosted workflow and a real automated deployment still need verification. Keep DEPLOY_ENABLED=false until the [setup checklist](SETUP.md#activation-checklist) is complete.
