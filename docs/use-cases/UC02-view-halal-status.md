# Use-Case Specification: View Halal Status of a Product

## Table of Contents

1. [Brief Description](#1-brief-description)
2. [Flow of Events](#2-flow-of-events)
   - [2.1 Basic Flow](#21-basic-flow)
   - [2.2 Alternative Flows](#22-alternative-flows)
     - [2.2.1 No Stored Assessment Exists](#221-no-stored-assessment-exists)
     - [2.2.2 Assessment Cannot Be Completed](#222-assessment-cannot-be-completed)
   - [Activity Diagram](#activity-diagram)
3. [Special Requirements](#3-special-requirements)
   - [3.1 Assessment Explanation](#31-assessment-explanation)
   - [3.2 Product Information](#32-product-information)
   - [3.3 Response Time](#33-response-time)
   - [3.4 Usability](#34-usability)
   - [3.5 Interfaces and Availability](#35-interfaces-and-availability)
4. [Preconditions](#4-preconditions)
5. [Postconditions](#5-postconditions)
6. [Extension Points](#6-extension-points)
   - [6.1 Assessment Result Actions](#61-assessment-result-actions)

## 1. Brief Description

A **User** views the halal status of a selected packaged food product. The system first checks whether a stored assessment is available. When no stored assessment exists, the system normalises the product data already stored for the selected product, runs the assessment, and stores the result. The system then displays the product details, halal status, and a justification.

Halal means permissible, lawful, and clean under Islamic dietary guidelines. The assessment is based on available product information such as ingredients, certifications, manufacturer, and country of origin. This use case is limited to packaged food products; restaurants and freshly prepared food are outside its scope.

**Primary actor:** User<br>
**Supporting actors:** Halal assessment pipeline<br>
**Trigger:** The user selects a product and wants to know its halal status.

## 2. Flow of Events

### 2.1 Basic Flow

1. The user selects a product.
2. The system checks the assessment-results database for a stored halal assessment for the selected product.
3. The system retrieves the stored assessment.
4. The system prepares the available product image, product details, halal status, and the justification for that status.
5. The system displays the product details and halal assessment to the user. For an explicitly saved image product, the system displays its front image and saved-image gallery.
6. The use case ends.

### 2.2 Alternative Flows

#### 2.2.1 No Stored Assessment Exists

At [step 2 of the basic flow](#21-basic-flow), no stored assessment exists for the selected product.

1. The system normalises the product data already stored for the selected product into the canonical format used by the halal assessment pipeline. This format is also used for data reviewed after an [uploaded product photo (UC03)](UC03-upload-product-photo.md).
2. OpenAI assesses the canonical product information using the [documented assessment prompt](../prompts/#2-halal-assessment-prompt), whose executable definition is in the [`LanguageModelPipeline` source](../../backend/src/main/java/com/eatinghalal/service/LanguageModelPipeline.java#L55-L73), and the strict response schema.
3. The backend validates the response shape, verdict, confidence, limitations, formatted ingredients and quoted ingredient evidence. Invalid output receives one constrained retry and continued failure produces no assessment.
4. The system stores the validated assessment in the assessment-results database.
5. The flow resumes at [step 4 of the basic flow](#21-basic-flow).

#### 2.2.2 Assessment Cannot Be Completed

At [step 1 of alternative flow 2.2.1](#221-no-stored-assessment-exists), the selected product does not contain reliable ingredients, or at [step 2 of alternative flow 2.2.1](#221-no-stored-assessment-exists), the assessment service is unavailable or returns invalid output.

1. The system informs the user that a confirmed halal assessment cannot currently be produced.
2. The system does not display an unsupported assessment as a confirmed result.
3. The use case ends.

### Activity Diagram

![Activity Diagram](../assets/images/UC02-view-halal-status.png)

[PlantUML source](../assets/plantuml-code/UC02-view-halal-status.puml) | [Cucumber feature](../../backend/src/test/resources/features/uc02_view_halal_status.feature)

## 3. Special Requirements

### 3.1 Assessment Explanation

The system shall display a halal status with a plain-language justification, flagged ingredient evidence, confidence and limitations. The status shall be **Halal**, **Haram**, **Mashbooh**, or **Unknown** according to the validated model response.

### 3.2 Product Information

The assessment pipeline shall receive the same canonical product-data structure regardless of whether the selected product originated from an external product [API](../Glossary.md#api), the hosted database, or reviewed packaging-photo processing. When information is available, this structure shall include certifications, ingredients, manufacturer, manufacturer address, and country of origin. The displayed product details shall use the available provider or saved front image. An explicitly saved image product shall also display thumbnails for its stored views and allow each thumbnail to be opened at full size.

### 3.3 Response Time

When a stored assessment exists, the system should display it within 3 seconds under normal load. Creating a new assessment may take longer.

### 3.4 Usability

The assessment-result screen shall be understandable without prior training and shall clearly distinguish the halal status from its supporting justification. The front image shall remain visually associated with the product identity, while the optional saved-image gallery shall follow the product information so it does not interrupt the assessment evidence.

### 3.5 Interfaces and Availability

The web application communicates with its backend using [HTTP](../Glossary.md#http) or [HTTPS](../Glossary.md#https), depending on the deployment. The backend communicates with the assessment service over [HTTPS](../Glossary.md#https). If the assessment pipeline is unavailable or rejects the available evidence, the system shall not present an unsupported assessment as a confirmed result.

## 4. Preconditions

1. The EatingHalal web application is available to the user.
2. The user has selected a product from a [product search (UC01)](UC01-search-product.md) or [product-photo upload (UC03)](UC03-upload-product-photo.md).
3. To create a new assessment, the selected stored product contains reliable ingredients and the assessment pipeline is available.

## 5. Postconditions

1. The user has been shown the selected product's details, halal status, and supporting justification, or has been informed that a confirmed assessment cannot be produced.
2. If no stored assessment was available and a new assessment was completed, the resulting assessment is stored in the assessment-results database for later retrieval.

## 6. Extension Points

### 6.1 Assessment Result Actions

After the system displays the halal assessment, the implemented interface offers actions according to the stored state and verdict:

- For a temporary result produced from an [uploaded product photo (UC03)](UC03-upload-product-photo.md), the user may return to the explicit save flow in [UC03](UC03-upload-product-photo.md).
- For a stored result whose current verdict is Halal, the user may add the product through [Manage Shopping List (UC05)](UC05-manage-shopping-list.md).
