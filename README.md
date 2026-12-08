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

- [AI Halal and OCR Text Format Prompt Design](docs/prompts/)
- [Architecture](docs/architecture/)
  - [Data Stewardship](docs/architecture/DataStewardship.md)
  - [Software Architecture Document](docs/architecture/SoftwareArchitectureDocument.md)
- [Deployment](deploy/)
  - [Overview](deploy/README.md)
  - [Setup and Activation](deploy/SETUP.md)
- [Frontend](docs/ui/)
  - [Design and Implementation](docs/ui/README.md)
  - [Screenshots](#screenshots-of-frontend)
- [Glossary](docs/Glossary.md)
- [Recorded Test Videos](docs/assets/videos/)
  - [Cucumber Acceptance Tests](docs/assets/videos/cucumber-tests.mp4)
  - [System Use-Case Demo](docs/assets/videos/system-use-case-demo.mp4)
- [Setup](docs/setup/)
  - [GitHub Actions](docs/setup/github-actions.md)
  - [Local Demo](docs/setup/local-demo.md)
- [Software Requirements Specification](docs/SoftwareRequirementsSpecification.md)
- [Use Cases](docs/use-cases/)
  - [Overview](docs/use-cases/README.md)
  - [UC01 — Search for a Product](docs/use-cases/UC01-search-product.md)
  - [UC02 — View Halal Status of a Product](docs/use-cases/UC02-view-halal-status.md)
  - [UC03 — Upload Product Packaging Photo](docs/use-cases/UC03-upload-product-photo.md)
  - [UC04 — Manage Stored Halal Assessment Results](docs/use-cases/UC04-manage-stored-halal-assessment-results.md)
  - [UC05 — Manage Shopping List](docs/use-cases/UC05-manage-shopping-list.md)

## Overview

The application implements combined stored and Open Food Facts product search with available product images, saved-product image galleries, local [CPU](docs/Glossary.md#cpu)-based packaging [OCR](docs/Glossary.md#ocr) for [JPEG](docs/Glossary.md#jpeg), [PNG](docs/Glossary.md#png) and WebP images, OpenAI-powered structuring and halal screening with validated [JSON](docs/Glossary.md#json), reviewed product data, personal shopping-list [CRUD](docs/Glossary.md#crud), and administrator review and deletion of stored assessments. Image-derived assessments are temporary by default and write nothing to the database. A signed-in user may explicitly save a product by providing its name, description, front view and packaging-information view; a third extra view is optional. Only explicitly saved submissions retain their product data, assessment and selected images. Stored product details show the front image and a gallery that opens each saved image at full size. Images are never sent to OpenAI. Generated results are best-shot screenings rather than halal certifications. The [VM](docs/Glossary.md#vm) deployment at [eating-halal.uni-projects.james-benjamin.com](https://eating-halal.uni-projects.james-benjamin.com/) uses native PostgreSQL, Nginx, systemd and verified GitHub Actions deployment.

## Technology Stack

- **Backend:** Java 17, Spring Boot, PostgreSQL
- **Frontend:** React, Vite, [Material UI](https://mui.com/material-ui/) with a project theme
- **Testing:** Cucumber, JUnit, RestAssured
- **Local database setup:** Docker Compose or native PostgreSQL helper
- **[CI/CD](docs/Glossary.md#cicd):** GitHub Actions checks, checked release artifacts, gated SSH deployment, health validation and rollback verified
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
- [EatingHalal Public Dashboard](https://eatinghalal.youtrack.cloud/dashboard?id=177-2)
- [GitHub Repository](https://github.com/tameemraihan/EatingHalal)

## Screenshots of Frontend

<p>
<a href="docs/ui/mockups/check-desktop.png"><img src="docs/ui/mockups/check-desktop.png" alt="Product check" width="180"></a>
<a href="docs/ui/mockups/results-desktop.png"><img src="docs/ui/mockups/results-desktop.png" alt="Search results" width="180"></a>
<a href="docs/ui/mockups/empty-desktop.png"><img src="docs/ui/mockups/empty-desktop.png" alt="No search results" width="180"></a>
<a href="docs/ui/mockups/assessment-desktop.png"><img src="docs/ui/mockups/assessment-desktop.png" alt="Mashbooh assessment" width="180"></a>
<a href="docs/ui/mockups/halal-desktop.png"><img src="docs/ui/mockups/halal-desktop.png" alt="Halal assessment" width="180"></a>
<a href="docs/ui/mockups/temporary-desktop.png"><img src="docs/ui/mockups/temporary-desktop.png" alt="Temporary assessment" width="180"></a>
<a href="docs/ui/mockups/image-desktop.png"><img src="docs/ui/mockups/image-desktop.png" alt="Image selection" width="180"></a>
<a href="docs/ui/mockups/review-desktop.png"><img src="docs/ui/mockups/review-desktop.png" alt="Ingredient review" width="180"></a>
<a href="docs/ui/mockups/save-desktop.png"><img src="docs/ui/mockups/save-desktop.png" alt="Explicit save" width="180"></a>
<a href="docs/ui/mockups/list-desktop.png"><img src="docs/ui/mockups/list-desktop.png" alt="Shopping list" width="180"></a>
<a href="docs/ui/mockups/admin-desktop.png"><img src="docs/ui/mockups/admin-desktop.png" alt="Admin review" width="180"></a>
<a href="docs/ui/mockups/account-desktop.png"><img src="docs/ui/mockups/account-desktop.png" alt="Sign-in dialog" width="180"></a>
</p>
