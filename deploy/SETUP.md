# Server and GitHub setup

The [deployment overview](README.md) explains the artifact flow. This guide completes the configuration without adding build tools to the VM. Perform server commands through your existing trusted SSH/console access. Replace host and user examples with your actual values. No real password, private key or server address belongs in Git.

## 1. Confirm the existing deployment

Before changing paths or services, identify your normal SSH username, the current application process, the existing .env location and PostgreSQL Compose project/volume names. Use selected non-secret output; never print the .env, a resolved Compose configuration or full container inspection output.

~~~sh
whoami
java -version
sudo docker compose version
sudo docker compose ls
sudo docker volume ls
~~~

Keep the existing database volume, project name and DATABASE_PASSWORD. Changing the Compose project name can select a new empty volume. Preserve existing source edits and operator checkouts when preparing the shared runtime; the new automated deployment does not use those checkouts.

## 2. Keep only runtime requirements on the VM

Keep the installed Java 21 runtime, Docker and Docker Compose v2. A headless Java runtime of version 17 or newer is sufficient. Check for systemd, OpenSSH, Bash, curl, GNU coreutils, flock and ss. On Debian, missing basic runtime utilities can be installed with:

~~~sh
sudo apt-get update
sudo apt-get install -y default-jre-headless curl util-linux coreutils iproute2 openssh-server
~~~

If Docker/Compose is absent, use the [official Debian installation guide](https://docs.docker.com/engine/install/debian/). The classroom baseline already includes them. GitHub performs compilation and tests elsewhere; the VM needs no gh, Git checkout, Node, npm, Maven, JDK or Actions runner.

Verify the VM and Google Cloud firewall allow SSH on port 22 from the deployment runner's network, and web access on port 8080 for the demo. Hosted runners do not have one permanent source IP; a rule allowing only your laptop will not allow Actions. Use the project's approved SSH access policy. PostgreSQL stays on loopback, with no public 5432 rule.

After cutover is verified, an operator can remove obsolete build caches and build tools that are unused by other workloads. Preserve the previous working deployment until the new runtime is verified.

## 3. Create a shared runtime and accounts

Use /opt/eatinghalal, or a comparable shared location under a root-owned parent. If that directory already contains a deployment or worktree, inspect it first and plan the migration rather than recursively changing ownership. Update DEPLOY_PATH, the unit paths and sudoers consistently if choosing another location. Paths with spaces or dots are not supported.

Choose an unprivileged application account and a dedicated SSH deployment account. These commands are for accounts/directories that do not already exist; reuse existing appropriate accounts rather than creating duplicates:

~~~sh
sudo groupadd -f eatinghalal-operators
sudo useradd --system --user-group --create-home --home-dir /var/lib/eatinghalal --shell /usr/sbin/nologin eatinghalal
sudo adduser --disabled-password --gecos "" eatinghalal-deploy
sudo usermod -aG eatinghalal-operators eatinghalal-deploy
sudo usermod -aG eatinghalal-operators YOUR_NORMAL_SSH_USER
sudo install -d -o root -g root -m 0755 /opt/eatinghalal /opt/eatinghalal/releases
sudo install -d -o root -g eatinghalal-operators -m 2775 /opt/eatinghalal/incoming
~~~

Reconnect group members' SSH sessions to pick up group membership. All normal SSH users can inspect the shared runtime and read public release files. The operator group can upload; activation is controlled by sudoers. The deployment account needs no Docker-group membership and no ability to edit the helper, units or secrets. Do not use chmod 777.

## 4. Put the application .env on the VM

Use the runtime fields in [the root environment template](../.env.example). The authoritative file will be /opt/eatinghalal/.env. Preserve existing database credentials when migrating. It contains values such as:

~~~dotenv
DATABASE_URL=jdbc:postgresql://127.0.0.1:5432/eatinghalal
DATABASE_USER=eatinghalal
DATABASE_PASSWORD=YOUR_EXISTING_DATABASE_PASSWORD
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_STRUCTURE_MODEL=gpt-4.1-mini
OPENAI_ASSESSMENT_MODEL=gpt-4.1-mini
~~~

Use plain NAME=value assignments, with no export statements or shell commands. Keep the file outside Git and set root ownership and mode 0600. Systemd reads it and supplies the variables to Java; the deployment account does not need to read it.

For an initial upload, set your local file to mode 0600, SCP it to a private location in your normal SSH account, then install it with sudo. For example, after ensuring the remote .ssh directory is private:

~~~sh
chmod 600 .env
scp .env YOUR_NORMAL_SSH_USER@YOUR_SERVER:.ssh/eatinghalal-runtime.env
~~~

In that trusted server session:

~~~sh
sudo install -o root -g root -m 0600 ~/.ssh/eatinghalal-runtime.env /opt/eatinghalal/.env
rm ~/.ssh/eatinghalal-runtime.env
~~~

Reuse or migrate the existing VM .env instead of overwriting its database password with a local example. Runtime secrets are not uploaded to GitHub, copied into the JAR or included in systemd unit text.

## 5. Install the activation helper once

From your development checkout, SCP [activate-release.sh](activate-release.sh) to your normal SSH account:

~~~sh
scp deploy/activate-release.sh YOUR_NORMAL_SSH_USER@YOUR_SERVER:activate-release.sh
~~~

On the server:

~~~sh
sudo install -d -o root -g root -m 0755 /usr/local/lib/eatinghalal
sudo install -o root -g root -m 0755 ~/activate-release.sh /usr/local/lib/eatinghalal/activate-release
rm ~/activate-release.sh
~~~

Install future helper changes only after review and manual validation. The automated workflow uploads release files and invokes this installed helper; it does not overwrite root-owned deployment code.

Use visudo to create /etc/sudoers.d/eatinghalal-deploy with:

~~~sudoers
eatinghalal-deploy ALL=(root) NOPASSWD: /usr/local/lib/eatinghalal/activate-release /opt/eatinghalal *
~~~

Keep sudo's normal environment-reset and secure-path behavior; do not grant SETENV or unrestricted sudo. The helper requires exactly two validated arguments and restarts only eatinghalal.service. Human operators can use their existing administrative sudo access for maintenance.

## 6. Install systemd and preserve PostgreSQL

Install actual unit files on the VM, outside Git. The following are examples; replace EXISTING_COMPOSE_PROJECT with the verified existing project name before installing the database unit. Store a root-owned, non-deployer-writable copy of the existing compose.yml at /etc/eatinghalal/compose.yml, preserving the existing volume and 127.0.0.1:5432 binding.

Use the existing deployment's Compose file if it has required local settings. If the repository's compose.yml is the verified configuration, SCP it to your normal SSH account, then install it:

~~~sh
scp compose.yml YOUR_NORMAL_SSH_USER@YOUR_SERVER:compose.yml
~~~

On the server:

~~~sh
sudo install -d -o root -g root -m 0755 /etc/eatinghalal
sudo install -o root -g root -m 0644 ~/compose.yml /etc/eatinghalal/compose.yml
rm ~/compose.yml
~~~

Create /etc/systemd/system/eatinghalal-database.service:

~~~ini
[Unit]
Description=EatingHalal PostgreSQL
Requires=docker.service
After=docker.service

[Service]
Type=oneshot
RemainAfterExit=yes
ExecStart=/usr/bin/docker compose --project-name EXISTING_COMPOSE_PROJECT --env-file /opt/eatinghalal/.env -f /etc/eatinghalal/compose.yml up --wait database
ExecStop=/usr/bin/docker compose --project-name EXISTING_COMPOSE_PROJECT --env-file /opt/eatinghalal/.env -f /etc/eatinghalal/compose.yml stop database

[Install]
WantedBy=multi-user.target
~~~

Create /etc/systemd/system/eatinghalal.service:

~~~ini
[Unit]
Description=EatingHalal application
Requires=eatinghalal-database.service
After=network-online.target eatinghalal-database.service
Wants=network-online.target

[Service]
Type=simple
User=eatinghalal
WorkingDirectory=/opt/eatinghalal
EnvironmentFile=/opt/eatinghalal/.env
Environment=SPRING_PROFILES_ACTIVE=demo
ExecStart=/usr/bin/java -Xms64m -Xmx384m -XX:MaxMetaspaceSize=128m -jar /opt/eatinghalal/current/application.jar
Restart=on-failure
RestartSec=5
TimeoutStopSec=30

[Install]
WantedBy=multi-user.target
~~~

Run systemctl daemon-reload after installing the units. Do not start the application until a validated JAR has been uploaded. Coordinate stopping the old foreground application just before the first activation to avoid a port conflict. Keep the database volume intact. Once activation succeeds, enable both services so PostgreSQL and the application start on reboot.

The public application uses port 8080 until a reverse proxy/domain/HTTPS setup is configured. Keep PostgreSQL private. Validate heap/native memory usage on the 1 GB VM after the first activation; the helper performs no builds on the VM.

## 7. Generate and authorize a deployment SSH key

On your computer, generate a dedicated key pair:

~~~sh
ssh-keygen -t ed25519 -C "eatinghalal-github-deploy" -f ~/.ssh/eatinghalal_deploy -N ""
~~~

The private file is ~/.ssh/eatinghalal_deploy; the public file ends in .pub. The empty passphrase permits unattended CI use. Keep the private file private and out of Git.

Upload the public key to your normal SSH account:

~~~sh
scp ~/.ssh/eatinghalal_deploy.pub YOUR_NORMAL_SSH_USER@YOUR_SERVER:eatinghalal_deploy.pub
~~~

In that trusted server session:

~~~sh
sudo install -d -o eatinghalal-deploy -g eatinghalal-deploy -m 0700 /home/eatinghalal-deploy/.ssh
sudo touch /home/eatinghalal-deploy/.ssh/authorized_keys
sudo chown eatinghalal-deploy:eatinghalal-deploy /home/eatinghalal-deploy/.ssh/authorized_keys
sudo chmod 0600 /home/eatinghalal-deploy/.ssh/authorized_keys
{ printf 'restrict '; cat ~/eatinghalal_deploy.pub; } | sudo tee -a /home/eatinghalal-deploy/.ssh/authorized_keys > /dev/null
rm ~/eatinghalal_deploy.pub
~~~

The restrict prefix disables PTY and forwarding while preserving SFTP/SCP and noninteractive commands. Do not copy the private key to the VM. If Google Cloud OS Login or another SSH policy controls this account, configure it through the approved policy and verify the dedicated key works before enabling deployment.

Test SSH using the dedicated key and no PTY:

~~~sh
ssh -T -i ~/.ssh/eatinghalal_deploy eatinghalal-deploy@YOUR_SERVER "id -un"
~~~

Confirm this account can write /opt/eatinghalal/incoming. Your normal SSH account can see the same directory; a separate deployment account does not create a separate application space.

## 8. Verify the host key and enter GitHub settings

Through trusted server access, obtain the host-key fingerprint:

~~~sh
sudo ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub
~~~

On your computer, collect the known-hosts entry and compare its fingerprint with the trusted value:

~~~sh
ssh-keyscan -t ed25519 YOUR_SERVER > eatinghalal-known-hosts
ssh-keygen -lf eatinghalal-known-hosts
~~~

A scan alone does not authenticate the host. Enter the verified entry, including hostname/IP and key, in GitHub. Use **Repository → Settings → Secrets and variables → Actions**. [github-settings.env.example](github-settings.env.example) is a reference; filling a local file does not import settings automatically.

| Repository secret | What to enter |
| --- | --- |
| DEPLOY_HOST | Your server IP/hostname, without scheme or port |
| DEPLOY_USER | eatinghalal-deploy, or your configured deployment account |
| DEPLOY_SSH_PRIVATE_KEY | Complete private key file contents, preserving all lines |
| DEPLOY_KNOWN_HOSTS | The verified known-hosts entry |

| Repository variable | What to enter |
| --- | --- |
| DEPLOY_PATH | /opt/eatinghalal, matching the units and sudoers |
| DEPLOY_ENABLED | false during setup; true after manual validation |

Create the production Actions environment, restrict its deployment branches to main, and configure any desired reviewers. Require frontend, backend and deployment-script checks before merging to main. No GitHub CLI is needed on the server; settings can be entered through the website.

## Activation checklist

1. Review and publish the workflow and deployment artifacts, then merge approved changes into main. Leave DEPLOY_ENABLED=false. Publishing requires the project's normal explicit review/approval.
2. Confirm the Actions checks pass and application-release is produced for the approved main commit. Download that artifact from the run's Artifacts section to your computer and extract its three files.
3. Upload the files with SCP using the deployment key into /opt/eatinghalal/incoming/FULL_COMMIT_SHA/. Create that directory first with a noninteractive SSH command. Do not upload .env or source/build caches.
4. As the deployment account, invoke the installed helper through sudo:

   ~~~sh
   sudo -n /usr/local/lib/eatinghalal/activate-release /opt/eatinghalal FULL_COMMIT_SHA
   ~~~

5. Verify current/COMMIT matches the checked SHA, local and public HTTP 200, the expected process/service, memory usage and shopping-list CRUD with an isolated test account. Preserve existing users' lists. Inspect only non-secret service logs. Verify your normal SSH account can inspect the shared release and use authorized maintenance access.
6. Enable eatinghalal-database.service and eatinghalal.service after success. Confirm service restart and SSH-disconnection behavior. A VM reboot check requires explicit authorization if it could interrupt other workloads.
7. Set DEPLOY_ENABLED=true. The next approved push to main runs all checks and transfers/activates its artifact automatically. PRs and workflow_dispatch run checks only. Verify that the actual deploy job succeeds; a CI-only run is not an automated deployment.

For inspection, use systemctl status eatinghalal.service and read /opt/eatinghalal/current/COMMIT. Trusted operators can inspect journalctl -u eatinghalal.service through their normal administrative access without printing secret configuration. Successful activations retain two releases; abandoned failed uploads can be cleaned from incoming after review. Rolling back the JAR does not reverse database migrations.

These files remain prepared artifacts until this checklist has been verified on the actual VM. The deployment uses coursework fixtures and demo accounts, not real-user data.
