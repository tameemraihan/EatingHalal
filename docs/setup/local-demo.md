# Local Demo Guide

## Prerequisites

Java 17 or newer, Node.js/npm, an OpenAI API key with available credit, and a modern browser. Compilation targets Java 17. The implementation was verified using the installed Java 25 runtime. The native demo/test helper uses real PostgreSQL binaries downloaded through Maven. On this Apple Silicon machine the library used its x86_64 PostgreSQL binary through existing emulation. Supported systems without those binaries/emulation should use an installed PostgreSQL instance or Docker instead.

Supply the API key only as an environment variable before starting the demo:

~~~sh
export OPENAI_API_KEY=your-api-key
~~~

The backend defaults to `https://api.openai.com/v1`, using `gpt-4o-mini` for OCR structuring and `gpt-4.1-mini` for the halal assessment. Override them with `OPENAI_BASE_URL`, `OPENAI_STRUCTURE_MODEL` and `OPENAI_ASSESSMENT_MODEL`. The startup script automatically loads the repository-root `.env` file when present. Images are never sent to OpenAI. Assessment-only images and derived data are discarded; an authenticated explicit save stores the front, packaging-information and optional extra images in PostgreSQL. Positioned OCR text is sent for structuring, and user-reviewed product data is sent for assessment. Never commit the API key; `.env` is ignored by Git. A ChatGPT subscription does not include API credit, which is billed separately.

## Start without Docker

From the repository root:

~~~sh
sh scripts/run-local-demo.sh
~~~

Open http://127.0.0.1:8080. Local accounts are demo, other and admin, each with password demo-password. These are synthetic development accounts and are created only in demo mode. Stop with Ctrl+C. The helper reuses its PostgreSQL data directory; set DEMO_DATABASE_DIRECTORY to an explicit local directory if desired. The default is under the operating system's temporary directory, so use a chosen persistent directory/Compose volume for longer-term data retention. Do not start two helpers against the same data directory simultaneously.

### Provision a deployment administrator

Do not enable the demo account seeder in a deployment. Configure `DATABASE_URL`, `DATABASE_USER` and `DATABASE_PASSWORD` for the deployed PostgreSQL database, then run the one-time provisioning command from a private terminal:

~~~sh
sh scripts/provision-admin.sh
~~~

The script prompts for the username and hides password input. It creates an administrator or promotes an existing account while replacing that account's password with a BCrypt hash. The password must contain at least 12 characters and must not exceed BCrypt's 72-byte input limit. Credentials are not written to the repository. Set `BACKEND_JAR` to the deployed executable JAR path to use the built artifact instead of Maven. For non-interactive deployment automation, supply `ADMIN_USERNAME` and `ADMIN_PASSWORD` through the platform's secret mechanism.

## Alternative: PostgreSQL through Docker

Copy .env.example to .env, choose a local DATABASE_PASSWORD, then run docker compose up -d database. Build the frontend and copy frontend/dist into backend/src/main/resources/static. Run the backend with DATABASE_PASSWORD set and SPRING_PROFILES_ACTIVE=demo. The JDBC URL/user default to localhost:5432/eatinghalal and eatinghalal. The Compose route was supplied but not exercised in this environment.

## Frontend development

~~~sh
cd frontend
npm ci
npm run dev
~~~

Vite proxies /api to the running backend on port 8080. For the integrated demo, run the production build through the startup script instead.

## Product data

External lookup is off by default for deterministic local demos. Set OFF_ENABLED=true to enable Open Food Facts fallback when no local product matches. OFF_USER_AGENT can supply an application/contact identifier. Imported records retain barcode, source URL and retrieval time. Provider ingredients/labels are not confirmed EatingHalal verdicts. Read the [Open Food Facts API requirements](https://openfoodfacts.github.io/openfoodfacts-server/api/) and [data license](https://world.openfoodfacts.org/data); the UI includes attribution. No images are submitted to Open Food Facts by this implementation.

## Demonstrate CRUD

1. Sign in as demo.
2. Search Demo Oat Drink and open its stored assessment.
3. Add it to the list: Create.
4. View the list: Read.
5. Set quantity to 3 and save: Update.
6. Refresh, or restart the server, and verify the quantity remains.
7. Sign in as other and verify that list is empty.
8. Return to demo and remove the product: Delete.
9. Sign in as admin to search/review stored assessments.
10. Search for a missing product, open the packaging panel, and select a JPEG, PNG or WebP image from the gallery or camera. Review the extracted fields and request an assessment; verify it is labelled temporary and not saved.
11. To test explicit persistence, choose Save, provide the mandatory name, description and front view, reuse the packaging-information image, optionally add an extra view, and submit while signed in.

Synthetic verdicts demonstrate the software, not real halal certification. The admin use case remains read-only.

## Run verification

~~~sh
cd backend
./mvnw clean test
~~~

This starts an isolated real PostgreSQL server, calls HTTP endpoints and writes `target/cucumber-reset-report.html`, `target/cucumber-reset-report.json` and Surefire reports. All 28 use-case scenarios execute. A separate CPU-model smoke test verifies RapidOCR, while the use-case scenarios use controlled OCR and language-model output so JSON validation and error cases remain repeatable without API cost. The frontend browser test exercises temporary image assessment and explicit product persistence against the configured OpenAI models.

Two Docker PostgreSQL Cucumber variants are also available. The persistent-safe suite connects to the `eatinghalal` database, applies any pending additive Flyway schema migrations, disables external product imports, and fingerprints every application table before and after each scenario. It performs only read-only or temporary processing and fails if any stored row changes:

~~~sh
sh scripts/run-persistent-cucumber.sh
~~~

The resetting suite runs all 28 acceptance scenarios against a separate `eatinghalal_test` database in the same Docker PostgreSQL server:

~~~sh
sh scripts/run-resetting-cucumber.sh
~~~

The resetting suite requires explicit reset permission, verifies PostgreSQL's actual connected database name and refuses any external database whose name does not end in `_test`. It never resets the persistent `eatinghalal` database. The script creates `eatinghalal_test` when it does not already exist.

With the integrated demo running:

~~~sh
cd frontend
npm ci
npx playwright install ffmpeg
npm run test:e2e
~~~

Browser checks use installed Google Chrome and produce screenshots/videos. Install Chrome or adjust the configured Playwright channel for your system.

Validate documentation with python3 scripts/check-documentation.py. Generate UML sources with python3 scripts/generate-diagrams.py. Render sources with PlantUML (headless Java; layout uses Smetana and does not require Graphviz). The supplied PNGs are ready for the architecture document. The [recording script](../../scripts/record-cucumber.mjs) captures a real running Maven/Cucumber process; it requires the frontend dependencies and video encoder. Its default Maven command is the project's wrapper.
