# Use-Case Specification: Upload Product Packaging Photo

## Table of Contents

1. [Brief Description](#1-brief-description)
2. [Flow of Events](#2-flow-of-events)
   - [2.1 Basic Flow](#21-basic-flow)
   - [2.2 Alternative Flows](#22-alternative-flows)
     - [2.2.1 Invalid Image File](#221-invalid-image-file)
     - [2.2.2 Unreadable Photo](#222-unreadable-photo)
     - [2.2.3 Missing Ingredients](#223-missing-ingredients)
     - [2.2.4 Explicitly Save the Product](#224-explicitly-save-the-product)
     - [2.2.5 Incomplete Save Submission](#225-incomplete-save-submission)
   - [Activity Diagram](#activity-diagram)
3. [Special Requirements](#3-special-requirements)
   - [3.1 Image Validation](#31-image-validation)
   - [3.2 Product Information](#32-product-information)
   - [3.3 Response Time](#33-response-time)
   - [3.4 Usability](#34-usability)
   - [3.5 Interfaces and Availability](#35-interfaces-and-availability)
4. [Preconditions](#4-preconditions)
5. [Postconditions](#5-postconditions)
6. [Extension Points](#6-extension-points)
   - [6.1 Structured Product Data Prepared](#61-structured-product-data-prepared)

## 1. Brief Description

A **User** chooses the packaging-image option directly or after an unsuccessful search, then selects an image of packaged food with the browser's file picker. The system validates the image, uses a local [CPU](../Glossary.md#cpu)-based Optical Character Recognition ([OCR](../Glossary.md#ocr)) engine to extract positioned text blocks, and asks OpenAI to reconstruct the label text and structure the ingredients and available manufacturing details. The backend validates the model response format before the user reviews the canonical product data. [OCR](../Glossary.md#ocr) wording differences do not block the response. The resulting assessment remains temporary unless the signed-in user explicitly saves a complete product submission.

**Primary actor:** User<br>
**Supporting actors:** Local Optical Character Recognition ([OCR](../Glossary.md#ocr)) engine; OpenAI [API](../Glossary.md#api)<br>
**Trigger:** The user wants to identify a packaged product by uploading a photo of its packaging.

## 2. Flow of Events

### 2.1 Basic Flow

1. The user chooses to upload a product packaging photo.
2. The user selects and uploads a photo.
3. The system validates the image file.
4. The system processes the valid image with the local [OCR](../Glossary.md#ocr) engine.
5. The [OCR](../Glossary.md#ocr) engine extracts recognised text and confidence scores from the image.
6. The system evaluates the extracted text and its confidence.
7. OpenAI uses the [documented packaging-structuring prompt](../prompts/#1-packaging-structuring-prompt), whose executable definition is in the [`LanguageModelPipeline` source](../../backend/src/main/java/com/eatinghalal/service/LanguageModelPipeline.java#L22-L53), to reconstruct readable full-label text and structure the available ingredients, product name, manufacturer, address, and country-of-origin data from the [OCR](../Glossary.md#ocr) blocks and coordinates. It also reports uncertain fragments.
8. The backend validates the required [JSON](../Glossary.md#json) structure, required fields, confidence ranges, full-label text, and uncertainty list without rejecting [OCR](../Glossary.md#ocr)/model wording differences.
9. The system prepares the validated data in the canonical product-data format used by the halal assessment pipeline.
10. The user reviews or corrects the ingredients and requests a best-shot assessment using the [documented assessment prompt](../prompts/#2-halal-assessment-prompt) implemented in the [`LanguageModelPipeline` source](../../backend/src/main/java/com/eatinghalal/service/LanguageModelPipeline.java#L55-L73).
11. The system returns the validated assessment without persisting the image, product data or assessment.
12. Unless the user explicitly chooses to save the product, the use case ends with no database write.

### 2.2 Alternative Flows

#### 2.2.1 Invalid Image File

At [step 3 of the basic flow](#21-basic-flow), the image file is invalid.

1. The system returns an invalid-image error to the user.
2. The user uploads another product photo.
3. The flow resumes at [step 3 of the basic flow](#21-basic-flow).

#### 2.2.2 Unreadable Photo

At [step 6 of the basic flow](#21-basic-flow), the extracted text has insufficient confidence and the photo is unreadable.

1. The system informs the user that the photo cannot be read reliably.
2. The system asks the user to upload another product photo.
3. The user uploads a replacement photo.
4. The flow resumes at [step 3 of the basic flow](#21-basic-flow).

#### 2.2.3 Missing Ingredients

At [step 7 of the basic flow](#21-basic-flow), ingredients could not be extracted. Manufacturer and other product details are optional and do not activate this flow.

1. The system identifies ingredients as the only missing required field.
2. The user reviews and enters the ingredients from the packaging or chooses another image.
3. Once ingredients are available, the flow resumes at [step 9 of the basic flow](#21-basic-flow).

#### 2.2.4 Explicitly Save the Product

At [step 12 of the basic flow](#21-basic-flow), the user chooses to save the image-derived product.

1. The system requires the user to sign in.
2. The user provides a product name and product description.
3. The user supplies a product front-view image and a packaging-information image. The image used for extraction may be reused as the packaging-information image.
4. The user may supply one optional extra product image.
5. The system validates all submitted metadata and images.
6. The system atomically stores the product, assessment, required images and optional extra image.
7. The system displays the stored front view and a thumbnail gallery of all stored product images. The user may select a thumbnail to view the full image.
8. The system marks the result as stored and the use case ends.

#### 2.2.5 Incomplete Save Submission

At [step 5 of alternative flow 2.2.4](#224-explicitly-save-the-product), a mandatory field or required image is missing or invalid.

1. The system rejects the save and identifies the missing or invalid requirement.
2. The system does not retain the image-derived product data, assessment or submitted images.
3. The user may correct the submission and resume at [step 2 of alternative flow 2.2.4](#224-explicitly-save-the-product).

### Activity Diagram

![Activity Diagram](../assets/images/UC03-upload-product-photo.png)

[PlantUML source](../assets/plantuml-code/UC03-upload-product-photo.puml) | [Cucumber feature](../../backend/src/test/resources/features/uc03_upload_product_photo.feature)

## 3. Special Requirements

### 3.1 Image Validation

The system shall validate the uploaded file before processing it and shall reject unsupported, corrupted, empty, or oversized image files. The implemented interface accepts [JPEG](../Glossary.md#jpeg), [PNG](../Glossary.md#png), and WebP files up to 5 [MB](../Glossary.md#mb), and the backend rejects decoded images over 20 megapixels. [HEIC](../Glossary.md#heic) and [HEIF](../Glossary.md#heif) are unsupported.

### 3.2 Product Information

OpenAI shall return the configured [JSON](../Glossary.md#json) structure for ingredients, reconstructed full-label text, uncertainty reporting, and optional product details. The backend shall reject unknown or missing response fields and invalid confidence values, but shall not reject a structurally valid response because its evidence wording differs from the [OCR](../Glossary.md#ocr) text. Ingredients are the only field required to continue to assessment; other details shall not block it when absent. Product name and description become mandatory only when the user explicitly saves the product.

### 3.3 Response Time

Under normal load, image validation should complete promptly. Local [OCR](../Glossary.md#ocr) and OpenAI processing shall use bounded request timeouts.

### 3.4 Usability

The photo-upload, error, and product-preview screens shall be understandable without prior training. The review screen shall distinguish the required ingredients field from optional product details and permit the user to correct extracted text. A saved product's detail page shall show its front image prominently and place a thumbnail gallery after the product information. Selecting a thumbnail shall open the corresponding full-size image.

### 3.5 Interfaces and Availability

The [OCR](../Glossary.md#ocr) engine runs locally. Images shall never be sent to OpenAI; only extracted [OCR](../Glossary.md#ocr) blocks and reviewed product data are sent. Assessment-only images, structured data and results shall not be retained. The explicit save path shall require authentication, mandatory name and description, a front-view image, a packaging-information image, and may accept one extra image. The save shall be atomic so a failed submission retains none of those records. Public read-only product-image endpoints shall expose only images attached to a stored product. The system shall not pass unreviewed extracted ingredients to the halal assessment pipeline; absent optional metadata shall not prevent a temporary assessment.

## 4. Preconditions

1. The EatingHalal web application is available to the user.
2. The user has a photo of a packaged food product to upload.
3. The local [OCR](../Glossary.md#ocr) engine and OpenAI [API](../Glossary.md#api) are available.

## 5. Postconditions

1. A valid uploaded photo has been processed, or the user has been informed why it could not be processed.
2. When sufficient information is extracted, canonical structured product data is available for [View Halal Status of a Product (UC02)](UC02-view-halal-status.md).
3. Unless the user completed [alternative flow 2.2.4](#224-explicitly-save-the-product), no image-derived product, assessment or image has been stored.
4. After a successful [alternative flow 2.2.4](#224-explicitly-save-the-product), the complete product, assessment and selected images are stored.

## 6. Extension Points

### 6.1 Structured Product Data Prepared

After the system prepares the structured product data, the user may continue to a related use case:

- [View Halal Status of a Product (UC02)](UC02-view-halal-status.md)
