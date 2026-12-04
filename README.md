# EatingHalal

A web application that helps users determine whether packaged food products comply with Islamic dietary guidelines.

## Repository Map

| Path | Contents |
|---|---|
| [`docs/SoftwareRequirementsSpecification.md`](docs/SoftwareRequirementsSpecification.md) | Full software requirements specification |
| [`docs/Glossary.md`](docs/Glossary.md) | Abbreviations, full forms and project-specific definitions |
| [`docs/use-cases/`](docs/use-cases/) | Use-case specifications (UC01–UC05 documented) |
| [`docs/assets/images/`](docs/assets/images/) | Rendered diagram images ([PNG](docs/Glossary.md#png)) |
| [`docs/assets/plantuml-code/`](docs/assets/plantuml-code/) | PlantUML diagram sources |
| [`backend/`](backend/) | Java Spring Boot backend |
| [`frontend/`](frontend/) | React client and browser checks |
| [`backend/src/test/resources/features/`](backend/src/test/resources/features/) | Cucumber feature files |

## Project Documentation

- [Glossary](docs/Glossary.md)
- [Software Architecture Document](docs/architecture/SoftwareArchitectureDocument.md)
- [Data responsibilities](docs/architecture/DataStewardship.md)
- [Setup and running the local demo](docs/setup/local-demo.md)
- [GitHub Actions checks and deployment setup](docs/setup/github-actions.md)
- [Deployment folder: artifact flow and complete server instructions](deploy/README.md)
- [Frontend design and review notes](docs/ui/README.md)
- [Weekly submissions](docs/submissions/README.md)

## Implementation Status

The application implements product search, local [CPU](docs/Glossary.md#cpu)-based packaging [OCR](docs/Glossary.md#ocr) for [JPEG](docs/Glossary.md#jpeg), [PNG](docs/Glossary.md#png) and WebP images, OpenAI-powered structuring and halal screening with validated [JSON](docs/Glossary.md#json), reviewed product data, personal shopping-list [CRUD](docs/Glossary.md#crud) and admin review. Image-derived assessments are temporary by default and write nothing to the database. A signed-in user may explicitly save a product by providing its name, description, front view and packaging-information view; a third extra view is optional. Only explicitly saved submissions retain their product data, assessment and selected images. Images are never sent to OpenAI. Generated results are best-shot screenings rather than halal certifications. A manual classroom [VM](docs/Glossary.md#vm) deployment is documented. GitHub Actions checks and gated deployment are prepared; activation and hosted verification remain outstanding.

## Technology Stack

- **Backend:** Java 17, Spring Boot, PostgreSQL
- **Frontend:** React, Vite, [Material UI](https://mui.com/material-ui/) with a project theme
- **Testing:** Cucumber, JUnit, RestAssured
- **Local database setup:** Docker Compose or native PostgreSQL helper
- **[CI/CD](docs/Glossary.md#cicd):** GitHub Actions checks and gated deployment prepared; hosted execution and server deployment awaiting configuration and verification
- **Project management:** YouTrack

## Run Locally

~~~sh
sh scripts/run-local-demo.sh
~~~

Open http://127.0.0.1:8080. See the [guide](docs/setup/local-demo.md) for prerequisites, isolated tests, PostgreSQL persistence, local accounts and provider settings.

## Test Against Docker PostgreSQL

Run the persistent-safe Cucumber checks against the application database. These scenarios fingerprint all application tables and fail if any stored row changes:

~~~sh
sh scripts/run-persistent-cucumber.sh
~~~

Run the complete reset-capable acceptance suite against the separate `eatinghalal_test` database:

~~~sh
sh scripts/run-resetting-cucumber.sh
~~~

The reset runner requires explicit permission and refuses any external database whose actual PostgreSQL name does not end in `_test`. See the [local setup guide](docs/setup/local-demo.md) for details.

## Links

- [EatingHalal Blog](https://eatinghalal2.wordpress.com)
- [GitHub Repository](https://github.com/tameemraihan/EatingHalal)
