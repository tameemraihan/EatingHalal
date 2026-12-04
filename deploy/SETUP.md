# Server and GitHub setup

The [deployment overview](README.md) explains the artifact flow. This guide records the verified native-PostgreSQL deployment. Builds run on GitHub-hosted runners; the VM only runs checked artifacts. Never record passwords, private keys, tokens or environment-file contents in Git, screenshots or command output.

## 1. Runtime baseline

The verified runtime uses Debian 13 on a Google Cloud e2-micro VM with Java 21, native PostgreSQL 16, Nginx and systemd. Java still targets version 17. PostgreSQL and the application are private loopback services; only SSH, HTTP and HTTPS need public firewall rules. Docker, a Git checkout, GitHub [CLI](../docs/Glossary.md#cli), Node, npm, Maven, a [JDK](../docs/Glossary.md#jdk) and an Actions runner are not required on the VM.

Check the lightweight runtime tools:

~~~sh
java -version
command -v curl flock realpath sha256sum ss systemctl
~~~

## 2. Native PostgreSQL 16

Use PostgreSQL 16 to match the checked development and CI baseline. On Debian releases whose default repository supplies another major version, add the [official PostgreSQL Debian repository](https://www.postgresql.org/download/linux/debian/) through its packaged helper:

~~~sh
sudo apt-get update
sudo apt-get install -y postgresql-common ca-certificates
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh
sudo apt-get install -y postgresql-16
~~~

PostgreSQL must listen only on loopback. The verified e2-micro settings are:

~~~sh
sudo -u postgres psql -X -v ON_ERROR_STOP=1 \
  -c "ALTER SYSTEM SET max_connections = '20';" \
  -c "ALTER SYSTEM SET shared_buffers = '128MB';" \
  -c "ALTER SYSTEM SET effective_cache_size = '512MB';" \
  -c "ALTER SYSTEM SET work_mem = '4MB';" \
  -c "ALTER SYSTEM SET maintenance_work_mem = '64MB';"
sudo systemctl restart postgresql@16-main
~~~

Create a least-privilege role and fresh database. The password prompt does not echo input; store the value in a password manager and never put it on a command line:

~~~sh
sudo -u postgres createuser --no-superuser --no-createdb --no-createrole --pwprompt eatinghalal
sudo -u postgres createdb --owner=eatinghalal eatinghalal
psql -h 127.0.0.1 -U eatinghalal -d eatinghalal -X -c "SELECT current_user, current_database();"
~~~

## 3. Shared runtime and accounts

Use one shared runtime for all maintainers and automation:

~~~sh
sudo groupadd --system eatinghalal
sudo groupadd --system eatinghalal-operators
sudo useradd --system --gid eatinghalal --home-dir /var/lib/eatinghalal \
  --create-home --shell /usr/sbin/nologin eatinghalal
sudo usermod -aG eatinghalal-operators YOUR_NORMAL_SSH_USER

sudo install -d -o eatinghalal -g eatinghalal -m 0750 /var/lib/eatinghalal
sudo install -d -o root -g eatinghalal-operators -m 2755 /opt/eatinghalal
sudo install -d -o root -g eatinghalal-operators -m 2770 /opt/eatinghalal/incoming
sudo install -d -o root -g eatinghalal-operators -m 2755 /opt/eatinghalal/releases
sudo install -d -o root -g root -m 0755 /opt/eatinghalal/bin
sudo install -d -o root -g eatinghalal -m 0750 /opt/eatinghalal/shared
~~~

Reconnect after group changes. Operators may inspect releases and upload to `incoming`; they cannot alter root-controlled releases or read runtime secrets. Do not use mode 777.

## 4. Protected runtime environment

Create `/opt/eatinghalal/shared/application.env` as root:`eatinghalal` mode 0640. The service account can read it; normal operators and the deployment account cannot.

~~~sh
sudo install -o root -g eatinghalal -m 0640 /dev/null \
  /opt/eatinghalal/shared/application.env
sudoedit /opt/eatinghalal/shared/application.env
~~~

Use plain assignments without `export` or shell commands:

~~~dotenv
DATABASE_URL=jdbc:postgresql://127.0.0.1:5432/eatinghalal
DATABASE_USER=eatinghalal
DATABASE_PASSWORD=YOUR_DATABASE_PASSWORD
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_STRUCTURE_MODEL=gpt-4.1-mini
OPENAI_ASSESSMENT_MODEL=gpt-4.1-mini
OPENAI_TIMEOUT_SECONDS=60
~~~

The database password and OpenAI key stay on the VM. They are not GitHub secrets because builds and artifact activation do not need them.

## 5. Application systemd service

Install `/etc/systemd/system/eatinghalal.service` outside Git:

~~~ini
[Unit]
Description=EatingHalal application
Requires=postgresql@16-main.service
After=network-online.target postgresql@16-main.service
Wants=network-online.target
ConditionPathExists=/opt/eatinghalal/current/application.jar
StartLimitIntervalSec=120
StartLimitBurst=3

[Service]
Type=simple
User=eatinghalal
Group=eatinghalal
WorkingDirectory=/opt/eatinghalal
EnvironmentFile=/opt/eatinghalal/shared/application.env
Environment=SPRING_PROFILES_ACTIVE=demo
Environment=SERVER_ADDRESS=127.0.0.1
ExecStart=/usr/bin/java -Xms64m -Xmx384m -XX:MaxMetaspaceSize=128m -XX:+ExitOnOutOfMemoryError -jar /opt/eatinghalal/current/application.jar
Restart=on-failure
RestartSec=5
TimeoutStartSec=120
TimeoutStopSec=30
SuccessExitStatus=143
UMask=0027
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
StateDirectory=eatinghalal
StateDirectoryMode=0750

[Install]
WantedBy=multi-user.target
~~~

Validate before activation:

~~~sh
sudo systemctl daemon-reload
sudo systemd-analyze verify /etc/systemd/system/eatinghalal.service
~~~

After the first checked activation, enable boot persistence:

~~~sh
sudo systemctl enable postgresql.service eatinghalal.service
~~~

## 6. Nginx and HTTPS

Nginx is the only public web process. It proxies the domain to `http://127.0.0.1:8080`; PostgreSQL stays on loopback and port 8080 should not have a public firewall rule. Configure the domain's DNS A record for the VM's reserved address, then use Certbot to obtain and renew HTTPS. The verified public URL is [eating-halal.uni-projects.james-benjamin.com](https://eating-halal.uni-projects.james-benjamin.com/).

Verify each boundary:

~~~sh
sudo nginx -t
sudo ss -lntp | grep -E ':(443|8080|5432)'
curl --fail --silent --output /dev/null --write-out '%{http_code}\n' \
  http://127.0.0.1:8080/
~~~

## 7. Activation helper and deployment identity

Install the reviewed [activation helper](activate-release.sh) once as `/usr/local/lib/eatinghalal/activate-release`, root:root mode 0755. Validate its checksum and run [the failure-path tests](../scripts/tests/test_deployment.py) before installation. Automated deployment never overwrites this privileged file.

Create a dedicated SSH account and give it upload access only through the operator group. Install only its public key; the private key belongs in GitHub.

~~~sh
sudo adduser --disabled-password --gecos "" eatinghalal-deploy
sudo usermod -aG eatinghalal-operators eatinghalal-deploy
sudo install -d -o eatinghalal-deploy -g eatinghalal-deploy -m 0700 \
  /home/eatinghalal-deploy/.ssh
sudo install -o eatinghalal-deploy -g eatinghalal-deploy -m 0600 \
  DEPLOY_PUBLIC_KEY /home/eatinghalal-deploy/.ssh/authorized_keys
~~~

Create `/etc/sudoers.d/eatinghalal-deploy` with mode 0440 and validate it with `visudo -cf`:

~~~sudoers
eatinghalal-deploy ALL=(root) NOPASSWD: /usr/local/lib/eatinghalal/activate-release /opt/eatinghalal *
~~~

The helper validates argument count, canonical paths, directory ownership, commit markers, checksums and JAR signatures before switching. It requires the service to own port 8080 and return HTTP success. Failed startup restores the prior release. JAR rollback does not reverse database migrations.

## 8. GitHub Actions settings

Verify the VM's ED25519 host-key fingerprint through trusted console access before storing the corresponding known-hosts line. Do not trust `ssh-keyscan` by itself.

Configure these repository Actions secrets:

| Secret | Value |
| --- | --- |
| `DEPLOY_HOST` | Server hostname or address, without scheme or port |
| `DEPLOY_USER` | `eatinghalal-deploy` |
| `DEPLOY_SSH_PRIVATE_KEY` | Complete dedicated private key |
| `DEPLOY_KNOWN_HOSTS` | Verified ED25519 known-hosts line |

Configure these repository Actions variables:

| Variable | Value |
| --- | --- |
| `DEPLOY_PATH` | `/opt/eatinghalal` |
| `DEPLOY_ENABLED` | `false` until manual activation passes, then `true` |

The workflow's production environment can add reviewers and main-only deployment rules when repository-administrator access is available. Repository-level secrets and variables are sufficient for execution. Require the frontend, backend and deployment-script jobs before merging to `main` when branch protection is available.

## 9. Activation checklist

1. Keep `DEPLOY_ENABLED=false`. Run hosted checks and obtain the exact run's `application-release` artifact.
2. Verify `COMMIT`, `SHA256SUMS` and the JAR locally and again after upload.
3. Confirm a mismatched/corrupt artifact is rejected before switching.
4. Activate the checked artifact manually through the dedicated account.
5. Verify the current commit, service owner, loopback listener, local/public HTTP 200 and memory.
6. Verify a controlled failed startup restores the previous release.
7. Enable PostgreSQL and EatingHalal at boot and verify a direct service restart.
8. Set `DEPLOY_ENABLED=true` and trigger a main-branch push workflow. A manual workflow dispatch runs checks only.
9. Verify the actual deploy job, deployed commit and public shopping-list Create, Read, quantity Update, Delete and Clear with an initially empty isolated account. Clean only records created by verification.

## 10. Verified baseline

The [successful workflow run](https://github.com/tameemraihan/EatingHalal/actions/runs/47341598425) deployed main commit `764369f7c3ffdbfbcdc9800a01a83d5461b8a5c3`. Native PostgreSQL 16 and EatingHalal are enabled services; Nginx serves public HTTPS; direct public port 8080 is blocked; and Spring binds explicitly to loopback. Mismatched artifacts and failed startup were rejected, rollback restored the previous JAR, and public shopping-list CRUD/Clear passed with cleanup. The deployment uses synthetic coursework fixtures and known demo credentials; it is not suitable for real-user data.
