# Software Architecture Document: EatingHalal

## Table of Contents

- [1. Introduction](#1-introduction)
- [2. Architectural Representation](#2-architectural-representation)
- [3. Architectural Goals and Constraints](#3-architectural-goals-and-constraints)
- [4. Use-Case View](#4-use-case-view)
- [5. Logical View](#5-logical-view)
- [6. Process View](#6-process-view)
- [7. Deployment View](#7-deployment-view)
- [8. Implementation View](#8-implementation-view)
- [9. Data View](#9-data-view)
- [10. Size and Performance](#10-size-and-performance)
- [11. Quality](#11-quality)

## 1. Introduction

EatingHalal helps users find packaged food and review halal assessment evidence. Restaurants and freshly prepared foods are outside scope. This document describes the actual local implementation and explicitly identifies unfinished functionality. Requirements are in the [SRS](../SoftwareRequirementsSpecification.md); current implementation coverage is summarised in the [project README](../../README.md#overview).

Implemented: merged stored and optional Open Food Facts product search with product images, [CPU](../Glossary.md#cpu)-based packaging [OCR](../Glossary.md#ocr), OpenAI structuring, reviewed canonical data, schema-validated OpenAI assessment, admin-only review and confirmed deletion of stored assessments, personal shopping-list Create, Read, Update and Delete ([CRUD](../Glossary.md#crud)) operations, and a React client. Image-derived assessments are response-only by default. An authenticated explicit save requires product name, description, front image and packaging-information image; an extra image is optional. Only that path persists the product, assessment and selected images. Images are never sent to OpenAI. Seeded verdicts remain synthetic classroom fixtures and generated results are clearly presented as screenings rather than certifications.

## 2. Architectural Representation

The application is a layered client/server modular monolith. The browser runs React. Spring [MVC](../Glossary.md#mvc) controllers translate [HTTP](../Glossary.md#http)/[JSON](../Glossary.md#json) requests into service calls. Services enforce application rules, and Spring Data [JPA](../Glossary.md#jpa) repositories persist entities in PostgreSQL. Spring Security provides authenticated sessions, role checks and [CSRF](../Glossary.md#csrf) protection.

[MVC](../Glossary.md#mvc) labels identify responsibilities: React is the **View/presentation**; the [REST](../Glossary.md#rest) classes are **Controllers**; domain entities, services, repositories and source integrations comprise the **Model/application layer**. React is not described as an [MVC](../Glossary.md#mvc) framework. Since controllers return [JSON](../Glossary.md#json), Spring does not render the product [UI](../Glossary.md#ui) through server-side templates.

![Application architecture](../assets/images/architecture/SAD-Architecture.png)

[PlantUML source](../assets/plantuml-code/architecture/SAD-Architecture.puml)

## 3. Architectural Goals and Constraints

- Java 17 language target, Spring Boot 3.2.4, Maven, React and PostgreSQL. PostgreSQL was explicitly selected by the project owner.
- Separation of presentation, request handling, business rules, storage and external sources.
- Personal shopping lists survive application restart and are scoped to server-verified identity.
- Administrative assessment access requires an admin role; the public product result endpoint is separate.
- Stored results retain the evaluated input snapshot, evaluator identifier, version and assessment time. Imported provider labels alone do not authorize a confirmed verdict.
- OpenAI responses are schema constrained. The backend rejects unknown fields, invalid verdicts and inconsistent verdict/flag combinations before returning or persisting them. Evidence wording is retained for review but is not rejected merely because noisy [OCR](../Glossary.md#ocr) used different words.
- Quantity is 1–999 and each owner/product pair is unique. Deleting a list entry does not delete shared products or assessment history.
- External [API](../Glossary.md#api) calls use an identifying User-Agent, timeout, bounded caching and a conservative search throttle. No provider credentials are sent to the browser.
- Public [HTTPS](../Glossary.md#https) is verified through Nginx. Scalable capacity remains future work, and the [SRS performance goals](../SoftwareRequirementsSpecification.md#34-performance) have not been demonstrated by a load test.

## 4. Use-Case View

![Overall use-case diagram](../assets/images/SoftwareRequirementsSpecification-UseCases.png)

[PlantUML source](../assets/plantuml-code/SoftwareRequirementsSpecification-UseCases.puml) | [SRS use-case view](../SoftwareRequirementsSpecification.md#22-use-case-diagram)

| Use case | Application responsibilities | Coverage |
| --- | --- | --- |
| [Product search](../use-cases/UC01-search-product.md) | ProductController → ProductLookupService → ProductRepository / ProductDataClient | Every query merges local and external matches by stable identity; available provider or saved front images are displayed, and photo navigation is present in React. |
| [Halal-status viewing](../use-cases/UC02-view-halal-status.md) | ProductController → AssessmentService → LanguageModelPipeline → OpenAI → AssessmentRepository | Stored results, schema-validated best-shot screening and explicit unavailable response for insufficient evidence. |
| [Packaging photo](../use-cases/UC03-upload-product-photo.md) | React upload panel → PhotoController → PackagingExtractionService / PhotoProductService → [OCR](../Glossary.md#ocr) and LanguageModelPipeline → optional repositories | Temporary assessment by default; explicit authenticated save requires complete metadata and two required product images, with a third optional image. ProductController exposes the stored image list and individual views to the detail gallery. |
| [Stored assessment administration](../use-cases/UC04-manage-stored-halal-assessment-results.md) | Security role check → AdminAssessmentController → AssessmentService | Search results with available product images, detail review with saved-image gallery, and confirmed deletion of a selected assessment. |
| [Shopping list](../use-cases/UC05-manage-shopping-list.md) | Session identity → ShoppingListController → ShoppingListService → repositories | Add, view, quantity update, remove and clear; eligibility, duplicate and ownership rules. |

## 5. Logical View

### 5.1 Framework and high-level architecture

The Spring reference explains DispatcherServlet as the front controller and distinguishes controller/web infrastructure from shared services. The following framework diagram is reproduced from [Spring's Context Hierarchy documentation](https://docs.spring.io/spring-framework/reference/web/webmvc/mvc-servlet/context-hierarchy.html). It illustrates framework roles, not a claim that EatingHalal manually creates separate application contexts.

![Spring MVC framework context hierarchy](../assets/images/architecture/Spring-MVC-Context-Hierarchy.png)


### 5.2 Code-derived class diagram with [MVC](../Glossary.md#mvc) regions

![Code-derived class diagram](../assets/images/architecture/SAD-ClassDiagram.png)

[PlantUML source](../assets/plantuml-code/architecture/SAD-ClassDiagram.puml) | [Generator](../../scripts/generate-diagrams.py)

The generator reads production Java classes/interfaces, fields, public method names and dependency types. It groups them into controller and model responsibilities. It also extracts the default-exported React components from App, pages and component modules and shows them as presentation components. Configuration/bootstrap, shared helper components and detailed [DTO](../Glossary.md#dto) parameter signatures are omitted for readability. Test-step classes are not counted as production domain entities. [UML](../Glossary.md#uml) cardinalities for entity references correspond to foreign keys in the migration; they do not confer data-access permission.

The services control transactions and map entities to response records. [JPA](../Glossary.md#jpa) relations are eagerly fetched for this small demo to avoid returning uninitialized proxy fields. No credential-bearing entity is exposed as an [API](../Glossary.md#api) response. Synthetic demo accounts exist only when the demo setting is enabled; the public coursework deployment uses them and therefore accepts no real-user data. A one-time command can securely create or promote a deployment administrator, while general registration, recovery and account lifecycle management remain unimplemented.

## 6. Process View

Automated deployment is verified. The [GitHub Actions workflow](../../.github/workflows/ci-cd.yml) checks frontend lint, dependency advisories, component/[API](../Glossary.md#api) tests and build, plus backend Maven verification with real PostgreSQL. A main-branch deployment runs only after those checks pass, packages the checked frontend and backend into one release artifact, verifies the commit and checksum, transfers it through the dedicated [SSH](../Glossary.md#ssh) account and invokes the protected activation helper. The successful [hosted run](https://github.com/tameemraihan/EatingHalal/actions/runs/47341598425) deployed commit `764369f7c3ffdbfbcdc9800a01a83d5461b8a5c3`. Environment approvals and branch-protection rules await repository-administrator access. See the [setup and activation guide](../setup/github-actions.md). The local build/start procedure is documented in the [Local Demo Guide](../setup/local-demo.md).

## 7. Deployment View

![UML deployment diagram](../assets/images/architecture/SAD-Deployment.png)

[PlantUML source](../assets/plantuml-code/architecture/SAD-Deployment.puml)

The public deployment serves the built React files and [REST](../Glossary.md#rest) [API](../Glossary.md#api) from embedded Tomcat on loopback port 8080 behind Nginx and [HTTPS](../Glossary.md#https). The backend calls OpenAI over [HTTPS](../Glossary.md#https) with Structured Outputs, using `gpt-4.1-mini` for both [OCR](../Glossary.md#ocr) reconstruction and assessment by default. Native PostgreSQL 16 listens only on loopback port 5432 and persists under `/var/lib/postgresql/16/main`. The test/demo helper separately launches a real PostgreSQL server on a random loopback port. There is no H2/in-memory database substitution.

The verified public deployment uses a Google Cloud [VM](../Glossary.md#vm), native PostgreSQL, Nginx and systemd. The workflow builds a combined React/Spring Boot [JAR](../Glossary.md#jar) on GitHub-hosted runners and transfers it over [SSH](../Glossary.md#ssh) to `/opt/eatinghalal`. The [VM](../Glossary.md#vm) validates and runs checked releases but has no GitHub [CLI](../Glossary.md#cli), repository checkout, Node, npm, Maven, [JDK](../Glossary.md#jdk) or Actions runner. Java runs as the unprivileged `eatinghalal` account with explicit heap and metaspace limits. PostgreSQL and EatingHalal survive service restarts and are enabled at boot. The helper rejected mismatched artifacts and restored the prior release after a controlled failed-startup test.

## 8. Implementation View

Repository navigation and executable setup are available in the [README](../../README.md) and [Local Demo Guide](../setup/local-demo.md).

## 9. Data View

![PostgreSQL Enhanced Entity-Relationship (EER) model](../assets/images/architecture/SAD-DatabaseModel.png)

[PlantUML source](../assets/plantuml-code/architecture/SAD-DatabaseModel.puml) | [Initial Flyway migration](../../backend/src/main/resources/db/migration/V1__initial_schema.sql) | [Explicit-save migration](../../backend/src/main/resources/db/migration/V4__explicit_product_image_saves.sql) | [Display-image migration](../../backend/src/main/resources/db/migration/V5__product_display_images.sql)

The [EER](../Glossary.md#eer) diagram is generated from all versioned Flyway migrations applied to PostgreSQL. A product's display-image [URL](../Glossary.md#url) references an external provider front image or the public read-only endpoint for its saved front view. Additional read-only endpoints list the stored image roles and serve each view to the detail gallery. Hibernate validates the entity/schema mapping on startup. [IDs](../Glossary.md#id) use PostgreSQL Universally Unique Identifier ([UUID](../Glossary.md#uuid)) columns, times use time-zone-aware timestamps, owner/product and product/version pairs are unique, and quantity is constrained to 1–999. The schema field named `barcode` retains an external provider product code only for imported-record deduplication; the application has no barcode-search input or endpoint. Explicitly saved product images have one role per product. Shared products and assessments are not deleted when a personal entry is removed.

[Data inventory and stewardship](DataStewardship.md) identifies purposes, access boundaries and unresolved lifecycle decisions. Generated image assessments are not retained by default. The explicit save path atomically stores the product, assessment, required front and packaging-information images, and optional extra image. The initial demo data remains synthetic. All images are processed locally and are never sent to OpenAI; only [OCR](../Glossary.md#ocr) text and reviewed product data leave the application.

## 10. Size and Performance

Query results are bounded, provider searches are throttled and cached, and external calls time out. Those measures are not proof of the [SRS capacity/latency targets](../SoftwareRequirementsSpecification.md#34-performance). Concurrent-load measurements and service-level availability are outstanding.

## 11. Quality

Real [API](../Glossary.md#api) acceptance tests use RestAssured, Cucumber/JUnit and an isolated PostgreSQL server; no database is mocked. Controlled [OCR](../Glossary.md#ocr) and language-model adapters make semantic scenarios repeatable while production uses local RapidOCR and OpenAI. A controlled [HTTP](../Glossary.md#http) provider fixture tests adapter mapping, persistence and User-Agent handling. Browser checks exercise React [CRUD](../Glossary.md#crud), identity isolation, admin review and deletion, the two image-model calls and a mobile viewport.

Docker-backed acceptance testing has two intentionally separate trust boundaries. The persistent-safe suite connects to the application database, applies pending versioned schema migrations, disables external product imports and compares deterministic fingerprints of every application table before and after each scenario. It fails on any stored-row change. The reset-capable suite uses the separate `eatinghalal_test` database for fixture creation and cleanup. Reset execution requires an explicit opt-in, verifies `current_database()` against the configured target and refuses an external database whose name does not end in `_test`. Commands and operating details are in the [local setup guide](../setup/local-demo.md).

The five current-semester use cases have executable [API](../Glossary.md#api) acceptance coverage. [OCR](../Glossary.md#ocr) itself has a bundled [CPU](../Glossary.md#cpu)-model smoke test; scenario tests use controlled [OCR](../Glossary.md#ocr) and language-model adapters while exercising real image decoding, [HTTP](../Glossary.md#http), schema validation and PostgreSQL persistence.
