# GitHub Actions checks and deployment

The deployment instructions now live in the [deploy folder](../../deploy/README.md). Follow the [complete setup checklist](../../deploy/SETUP.md) for shared directory permissions, the private runtime .env, systemd, [SSH](../Glossary.md#ssh) key generation, verified host keys and GitHub secrets/variables.

The [workflow](../../.github/workflows/ci-cd.yml) checks every push and pull request. It lints, audits, tests and builds the frontend, then tests the backend with real isolated PostgreSQL and packages the frontend inside the Spring Boot [JAR](../Glossary.md#jar). Coverage, test reports and the combined application-release artifact are retained in Actions.

Deployment is gated on all check jobs, an approved main push and DEPLOY_ENABLED=true. It downloads the compiled release from the same run, verifies its commit/checksum and sends it by [SCP](../Glossary.md#scp) over [SSH](../Glossary.md#ssh). The root-owned [activation helper](../../deploy/activate-release.sh) validates the upload, switches releases and restarts systemd. The [VM](../Glossary.md#vm) needs a Java runtime and normal Linux runtime utilities; gh, Git, Node, npm, Maven, a [JDK](../Glossary.md#jdk) and an Actions runner are not required there.

See [github-settings.env.example](../../deploy/github-settings.env.example) for connection setting names and [.env.example](../../.env.example) for application runtime values. The [VM](../Glossary.md#vm) .env is not uploaded to GitHub or copied into the application artifact. Settings in example files are not imported automatically.

The existing Playwright suite remains a manual check; frontend CI uses jsdom without launching a browser. Local checks validate the code and artifact orchestration. Server setup, a successful hosted run, actual deployment and public shopping-list verification remain outstanding. Keep deployment disabled until the setup checklist is complete.
