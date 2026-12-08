# EatingHalal- Software Requirements Specification 

## Table of contents
- [Table of contents](#table-of-contents)
- [Introduction](#1-introduction)
    - [Purpose](#11-purpose)
    - [Scope](#12-scope)
    - [Definitions, Acronyms and Abbreviations](#13-definitions-acronyms-and-abbreviations)
    - [References](#14-references)
    - [Overview](#15-overview)
- [Overall Description](#2-overall-description)
    - [Vision](#21-vision)
    - [Use Case Diagram](#22-use-case-diagram)
	- [Technology Stack](#23-technology-stack)
- [Specific Requirements](#3-specific-requirements)
    - [Functionality](#31-functionality)
    - [Usability](#32-usability)
    - [Reliability](#33-reliability)
    - [Performance](#34-performance)
    - [Supportability](#35-supportability)
    - [Design Constraints](#36-design-constraints)
    - [Online User Documentation and Help System Requirements](#37-online-user-documentation-and-help-system-requirements)
    - [Purchased Components](#38-purchased-components)
    - [Interfaces](#39-interfaces)
    - [Licensing Requirements](#310-licensing-requirements)
    - [Legal, Copyright And Other Notices](#311-legal-copyright-and-other-notices)
    - [Applicable Standards](#312-applicable-standards)
- [Supporting Information](#4-supporting-information)

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification ([SRS](Glossary.md#srs)) describes all specifications for the application "EatingHalal". It includes an overview of this project and its vision, detailed information about the planned features, and the boundary conditions of the development process.

### 1.2 Scope
EatingHalal is a web application that helps users determine whether packaged food products comply with Islamic dietary guidelines. Halal is defined as food that is permissible, lawful, and clean according to Islamic dietary guidelines.

The application is scoped exclusively to **packaged food products** — restaurants and freshly prepared foods are out of scope.

Actors of this application are:
- **Users** — individuals seeking halal product information
- **Admins** — authorised users who search, review, and delete stored halal assessment results
- **External Services** — third-party product-data and language-model [APIs](Glossary.md#api) used to process product information

The system scope includes:
* **Product Lookup:**
  Users can search for a product or upload a photo of its packaging when no matching product is found.
* **Halal Assessment:**
  The system normalises product information from external [APIs](Glossary.md#api) or [OCR](Glossary.md#ocr) processing, evaluates the product, and displays a halal status with supporting rationale.
* **Assessment Administration:**
  Admins can search by product name, filter returned results by status, review stored halal assessment results, and delete a selected assessment after confirmation.
* **Shopping List:**
  Users can maintain a personal saved list of products with a current stored Halal assessment for reference during shopping.

### 1.3 Definitions, Acronyms and Abbreviations

The central [EatingHalal glossary](Glossary.md) provides full forms, project-specific descriptions, and stable link targets for abbreviations used across the documentation.

| Abbreviation | Explanation                         |
| ------------ | ----------------------------------- |
| [SRS](Glossary.md#srs)          | Software Requirements Specification |
| [UC](Glossary.md#uc)           | Use Case                            |
| [UCD](Glossary.md#ucd)          | Use Case Diagram                    |
| [n/a](Glossary.md#na)          | not applicable                      |
| [tbd](Glossary.md#tbd)          | to be determined                    |
| [API](Glossary.md#api)          | Application Programming Interface   |
| [FAQ](Glossary.md#faq)          | Frequently Asked Questions          |

### 1.4 References

| Title | Publishing organization |
| --- | --- |
| [EatingHalal Blog](https://eatinghalal2.wordpress.com) | EatingHalal Team |
| [GitHub](https://github.com/tameemraihan/EatingHalal) | EatingHalal Team |

### 1.5 Overview
The following chapter provides an overall description of this project including its vision and [Use Case Diagram](#22-use-case-diagram). The [third chapter](#3-specific-requirements) delivers specific requirements covering functionality, usability, reliability, performance, and design constraints. The [final chapter](#4-supporting-information) contains supporting information.
    
## 2. Overall Description

### 2.1 Vision
A world where no one has to wonder if their food is halal.

### 2.2 Use Case Diagram

The use case diagram is maintained as PlantUML source in [`SoftwareRequirementsSpecification-UseCases.puml`](./assets/plantuml-code/SoftwareRequirementsSpecification-UseCases.puml).

![Use Case Diagram](./assets/images/SoftwareRequirementsSpecification-UseCases.png)

#### Actors
- **User** (Application User)
- **Admin** (Authorised Assessment Administrator)
- **External Services** (Product-data and language-model [APIs](Glossary.md#api); [OCR](Glossary.md#ocr) runs locally inside EatingHalal)

#### Use Cases

| # | Use Case |
|---|----------|
| [UC01](./use-cases/UC01-search-product.md) | [Search for a Product](./use-cases/UC01-search-product.md) — User — Implemented |
| [UC02](./use-cases/UC02-view-halal-status.md) | [View Halal Status of a Product](./use-cases/UC02-view-halal-status.md) — User — Implemented |
| [UC03](./use-cases/UC03-upload-product-photo.md) | [Upload Product Packaging Photo](./use-cases/UC03-upload-product-photo.md) — User — Implemented |
| [UC04](./use-cases/UC04-manage-stored-halal-assessment-results.md) | [Manage Stored Halal Assessment Results](./use-cases/UC04-manage-stored-halal-assessment-results.md) — Admin — Implemented |
| [UC05](./use-cases/UC05-manage-shopping-list.md) | [Manage Shopping List](./use-cases/UC05-manage-shopping-list.md) — User — Implemented |

### 2.3 Technology Stack
The technology we use is:

Backend:
- Maven and Spring boot
- PostgreSQL

Frontend:
- React

[IDE](Glossary.md#ide):
-IntelliJ

Project Management:
- [YouTrack](https://eatinghalal.youtrack.cloud/dashboard?id=177-2)

Deployment:
- Docker Compose or the native helper for local PostgreSQL
- GitHub Actions checks and gated artifact deployment are prepared; hosted deployment verification remains outstanding

Testing:
-Cucumber
-JUnit
-RestAssured

## 3. Specific Requirements

### 3.1 Functionality

This section describes the five implemented use cases shown in the [Use Case Diagram](#22-use-case-diagram) and their functionality.

**This semester**, the implemented scope comprises [UC01](./use-cases/UC01-search-product.md), [UC02](./use-cases/UC02-view-halal-status.md), [UC03](./use-cases/UC03-upload-product-photo.md), [UC04](./use-cases/UC04-manage-stored-halal-assessment-results.md), and [UC05](./use-cases/UC05-manage-shopping-list.md):

#### 3.1.1 [UC01](./use-cases/UC01-search-product.md) — Search for a Product

The user searches for a packaged food product by entering its name. The system searches the hosted product database and available external product data sources on each query, persists usable provider results, and presents a deduplicated combined list. Repeating a search continues to show available external matches. Results display provider front images when available and saved front images for user-submitted products. When no match is found, the user can continue with photo upload.

[Use case specification](./use-cases/UC01-search-product.md)

#### 3.1.2 [UC02](./use-cases/UC02-view-halal-status.md) — View Halal Status of a Product

Once a selected product is stored, the system checks for its latest assessment. Selecting the same provider product again resolves to the same stored product and reuses that assessment. If none exists, the system normalises the product data already stored for that product and runs the halal assessment pipeline. The user is shown a verdict — Halal, Haram, Mashbooh, or Unknown — with a plain-language justification, ingredient evidence, confidence, and limitations.

[Use case specification](./use-cases/UC02-view-halal-status.md)

#### 3.1.3 [UC03](./use-cases/UC03-upload-product-photo.md) — Upload Product Packaging Photo

When no matching product is found, the user can upload a product-packaging photo. The system validates the file and uses [OCR](Glossary.md#ocr) and language-model processing to extract and structure product information for a temporary halal assessment. No image-derived result is stored by default. A signed-in user may explicitly add the product to the database by supplying a mandatory product name and description, a front-view image, a packaging-information image, and an optional third extra image. The stored product detail displays its front image and an end-of-content thumbnail gallery; selecting a thumbnail opens the full image.

[Use case specification](./use-cases/UC03-upload-product-photo.md)

#### 3.1.4 [UC04](./use-cases/UC04-manage-stored-halal-assessment-results.md) — Manage Stored Halal Assessment Results

An authorised Admin searches stored assessment results by product name and filters the returned results by status in the interface. Each result includes a medium-sized product image when available. The Admin can open a detail view containing the associated product details, images, halal status, and justification, then delete the selected assessment after explicit confirmation. Deletion retains the product and any shopping-list entries.

[Use case specification](./use-cases/UC04-manage-stored-halal-assessment-results.md)

#### 3.1.5 [UC05](./use-cases/UC05-manage-shopping-list.md) — Manage Shopping List

The authenticated user maintains a personal shopping list by saving products with stored Halal assessments, editing quantities from 1 to 999, and removing products that are no longer needed. The backend enforces ownership for every read and change. The list helps users retain products they intend to purchase or revisit.

[Use case specification](./use-cases/UC05-manage-shopping-list.md)

### 3.2 Usability
The implemented responsive interface is designed to make the current-semester workflows understandable without prior training or technical knowledge.

#### 3.2.1 No training time needed
Our goal is that a user opens the web application and can use the current-semester features without explanation or help. Product search, photo upload, halal-status viewing, and shopping-list management should all be immediately understandable.

#### 3.2.2 Familiar Feeling
We want to implement a web app with familiar designs and interactions. Users should be able to navigate the application using patterns they already know from other product lookup or food apps.

### 3.3 Reliability

#### 3.3.1 Availability
The server shall be available 95% of the time. Any planned downtime should be scheduled during off-peak hours to minimize disruption to users.

#### 3.3.2 Defect Rate
Our goal is to have no loss of user data. Shopping lists and stored halal assessment results must be preserved across sessions, even after a server restart or downtime.

### 3.4 Performance

#### 3.4.1 Capacity
The system should be able to handle thousands of concurrent requests. It should also be able to support an unrestricted number of users simultaneously searching for products.

#### 3.4.2 Response Time
Product lookup results should be returned within 3 seconds under normal load. Photo upload and [OCR](Glossary.md#ocr) analysis may take longer but should complete within 10 seconds.

### 3.5 Supportability

#### 3.5.1 Coding Standards
We will write code following common clean code standards. Variables, methods, and components will be named clearly by their function. This will keep the codebase readable and make further development easier.

#### 3.5.2 Testing Strategy
The application will have high test coverage. All critical functionality — including halal assessment logic, [API](Glossary.md#api) integrations, [OCR](Glossary.md#ocr) processing, stored-assessment management, and shopping-list operations — must be covered by unit and integration tests. Bugs should be discoverable and locatable quickly through automated testing.

### 3.6 Design Constraints
We are aiming for a modern, clean, and responsive web design. Functionality will be kept modular to allow independent development of frontend and backend.

The technology stack is:
- **Backend:** Java Spring Boot with a RESTful [API](Glossary.md#api) serving data in [JSON](Glossary.md#json) format
- **Frontend:** ReactJS
- **Communication:** [HTTP](Glossary.md#http)/[HTTPS](Glossary.md#https) protocol between frontend and backend

Supported platforms:
- Any modern web browser (Chrome, Firefox, Safari, Edge)
- Desktop and mobile browsers

### 3.7 Online User Documentation and Help System Requirements
The application currently relies on task labels, validation messages, assessment limitations, and the repository setup documentation. An in-application [FAQ](Glossary.md#faq) is not implemented.

### 3.8 Purchased Components
We don't have any purchased components yet. External [APIs](Glossary.md#api) used for product and ingredient data may require paid tiers as usage scales; these will be listed here when confirmed.

### 3.9 Interfaces

#### 3.9.1 User Interfaces
The implemented user interfaces are:
- **Home / Search Page** — allows users to search for a product by name
- **Search Results Page** — displays deduplicated matching products and available front images returned from hosted and external data sources
- **Photo Upload Page** — allows users to upload a product packaging photo for [OCR](Glossary.md#ocr)-based analysis
- **Halal Assessment Page** — displays the halal verdict and supporting justification for a product
- **Stored Assessments Page** — allows authorised Admins to search by product name, filter returned results by status, review stored assessment results, and delete a selected assessment after confirmation
- **Shopping List Page** — displays all products saved by the user with their halal verdicts

#### 3.9.2 Hardware Interfaces
([n/a](Glossary.md#na))

#### 3.9.3 Software Interfaces
The application is delivered as a React interface in a web browser. The backend exposes a RESTful [API](Glossary.md#api) consumed by the React frontend. Product-data and language-model services are integrated server-side; [OCR](Glossary.md#ocr) runs locally in the backend process.

#### 3.9.4 Communication Interfaces
The frontend and backend use [HTTP](Glossary.md#http) in the verified local demo and may use [HTTP](Glossary.md#http) or [HTTPS](Glossary.md#https) according to the deployment. External [API](Glossary.md#api) calls are made server-side over [HTTPS](Glossary.md#https). Public [HTTPS](Glossary.md#https) remains future deployment work.

### 3.10 Licensing Requirements
(to be determined)

### 3.11 Legal, Copyright, and Other Notices
We do not take responsibility for any incorrect halal verdicts resulting from inaccurate or outdated data provided by external [APIs](Glossary.md#api).

### 3.12 Applicable Standards
The development will follow common clean code standards and naming conventions. A definition of done will be established and added here once finalized.

## 4. Supporting Information
For any further information you can contact the EatingHalal team or check our [EatingHalal Blog](https://eatinghalal2.wordpress.com).

The team members are:
- Tamim
- Taha
- Benjamin
