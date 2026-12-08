# Data Stewardship and [CRC](../Glossary.md#crc) Evidence

These artifacts supplement the [architecture document](SoftwareArchitectureDocument.md). They record the application's data responsibilities, provenance and access boundaries.

## [CRC](../Glossary.md#crc) card

| Class | Responsibilities | Collaborators |
| --- | --- | --- |
| HalalAssessment | Represent a stored assessment version; retain verdict, rationale, input snapshot, evaluator identifier and creation time. | Product, AssessmentService, AssessmentRepository |

The entity represents the result; services coordinate application work and provider access. It does not make [HTTP](../Glossary.md#http) calls or infer permission from a database relationship.

## Data inventory

| Data | Meaning / purpose | Access / lifecycle |
| --- | --- | --- |
| Product name, brand, packaging, ingredients, labels and display-image [URL](../Glossary.md#url) | Imported, user-submitted or synthetic packaged-product evidence. | Public selected fields. Provider statements remain attributable; no authoritative verdict is inferred merely from a label. Provider images remain externally hosted; a user-submitted product uses its stored front image. |
| External provider product code, source [URL](../Glossary.md#url) and retrieval time | Stable provider identity, deduplication, provenance and freshness context across repeated searches. | Stored with imported records. The provider code is not accepted as user input and no barcode-search interface or endpoint exists. A newly supplied provider image link updates the imported product; broader refresh/freshness policy is still unresolved. |
| Assessment verdict, rationale, flagged evidence, confidence, limitations, model output, snapshot, evaluator and version | Derived interpretation of a particular reviewed input. | Public selected stored result; administrative collection restricted to admins. An authorised Admin may permanently delete a selected assessment after confirmation while retaining its product, product images, and shopping-list entries. No deletion audit record is retained. Broader retention and correction policy remains unresolved. |
| Account [ID](../Glossary.md#id), username, password hash and role | Identity and authorization. | Credentials are not [API](../Glossary.md#api) responses. Synthetic demo accounts are enabled in the controlled coursework deployment and use known credentials, so they must never hold real-user data. A one-time deployment command can create or promote an administrator using a BCrypt hash. General account registration, recovery and lifecycle management remain outstanding. |
| List entry, product, quantity and added time | Personal shopping intentions. | Server-scoped owner access. Deleting an entry does not delete shared evidence. |
| Assessment-only packaging image and derived result | Temporary input and output for extracting ingredients, reviewing evidence and producing a best-shot assessment. | Accepted as [JPEG](../Glossary.md#jpeg), [PNG](../Glossary.md#png) or WebP and processed locally. Neither the image, product, nor assessment is stored unless the user explicitly chooses the complete save flow. Images are never forwarded to OpenAI. |
| Explicitly saved product images | Front view, packaging-information view and optional extra view supplied to add an image-derived product to the database. | Requires an authenticated, explicit save with mandatory product name and description. Stored with the product in PostgreSQL; accepted formats are [JPEG](../Glossary.md#jpeg), [PNG](../Glossary.md#png) and WebP. Public, read-only product-image endpoints serve the front view for product displays and enumerate the saved views for the full-size gallery. |

## Governed derived product

HalalAssessment is the stored derived product. It references one Product and retains the reviewed input snapshot, evaluator identifier, validated model output, verdict, rationale, flagged evidence, confidence, limitations, version and time. Image-derived assessments remain response-only unless the user completes the explicit save flow. The current demo fixtures use synthetic evidence and are visibly identified. Generated results come from a [versioned OpenAI assessment prompt](../prompts/#2-halal-assessment-prompt) and strict response schema. The backend validates output shape, field presence, confidence ranges and verdict/flag consistency, but [OCR](../Glossary.md#ocr) wording differences do not block a result. Invalid output receives one constrained retry, and a second structural failure is not persisted or shown as a result. Certification verification and accountable expert review remain outside the automated screening.

## Executable rules

The [admin feature](../../backend/src/test/resources/features/uc04_manage_stored_halal_assessment_results.feature) checks that a non-admin receives 403 without assessment content. The [shopping-list feature](../../backend/src/test/resources/features/uc05_manage_shopping_list.feature) checks owner isolation, invalid quantities, duplicates, eligibility and [CSRF](../Glossary.md#csrf) denial against actual [HTTP](../Glossary.md#http) endpoints and PostgreSQL records. A quantity update by another user receives 404 and leaves the original entry unchanged.

These are application authorization checks, not a claim of complete legal compliance or institutional policy approval. Assessment deletion propagation is defined: only the selected assessment is permanently removed, while its product, product images, and shopping-list entries remain. Audit retention, production backups, and external-provider refresh and retention policy are not implemented.
