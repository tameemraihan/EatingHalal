# Frontend Design and Implementation

The implemented React frontend follows the five current use cases and consumes the Spring Boot [JSON](../Glossary.md#json) [API](../Glossary.md#api). The browser workflow, backend rules, and use-case specifications are the source of truth for current behavior. The mockups in this directory are captures of the implemented React interface at documented desktop and mobile viewports.

## Research

| Reference | Observed content hierarchy | Decision for EatingHalal |
| --- | --- | --- |
| [Yuka](https://yuka.io/en/) | Its product preview identifies the product, presents a prominent assessment, then separates ingredient concerns and positive information. | Put product identity above the verdict and place flagged ingredients directly below the explanation. |
| [Mustakshif](https://www.mustakshif.com/) | Its app previews separate product information, ingredient analysis, and supporting evidence. | Distinguish the ingredient assessment from product metadata and keep manufacturing details secondary. |
| [Open Food Facts](https://world.openfoodfacts.org/) | Product search is distinct from the contribution journey. | Keep checking separate from explicitly saving an image-derived product. |
| [Fig](https://www.figapp.com/) | Access was denied during research. | No design conclusions are attributed to this source. |

These observations come from public websites and app previews. They do not claim access to authenticated product flows. EatingHalal does not reproduce their branding, certification claims, or illustrations.

## Component System

The production interface uses [Material UI](https://mui.com/material-ui/) components with a project theme defined in [theme.js](../../frontend/src/theme.js). It retains [Material UI](https://mui.com/material-ui/)'s standard blue and semantic status palette while using Apple system fonts where available, locally bundled variable Inter elsewhere, responsive type sizes, stronger text weights, 44-pixel minimum controls, safe-area padding, and wrapping rules for long content.

The verdict remains readable as text independently of color. Product icons stand in for product imagery because the product [API](../Glossary.md#api) does not expose a displayable image [URL](../Glossary.md#url). The application uses the user's selected packaging image only during the image-review workflow.

## Use-Case Mapping

| Journey | Implemented screens and behavior |
| --- | --- |
| [Search for a product](../use-cases/UC01-search-product.md) | Name search and label-image entry are visible on the initial screen. Results show product name and available brand, package, and ingredient information. The label-image action remains available when no result matches. |
| [View halal status](../use-cases/UC02-view-halal-status.md) | The assessment screen shows product identity, verdict, justification, flagged ingredients, formatted label ingredients, confidence, limitations, source, and assessment date. A temporary result offers explicit product saving. A stored Halal result offers shopping-list addition. |
| [Upload packaging image](../use-cases/UC03-upload-product-photo.md) | The image picker accepts [JPEG](../Glossary.md#jpeg), [PNG](../Glossary.md#png), and WebP up to 5 [MB](../Glossary.md#mb). The user reviews editable ingredients, optional product metadata, reconstructed label text, and uncertain fragments before requesting an assessment. Explicit authenticated saving requires name, description, front view, and packaging-information view; one extra view is optional. |
| [Admin assessment review](../use-cases/UC04-manage-stored-halal-assessment-results.md) | An authorised Admin can list up to 30 recent matching assessments, search by product name, filter the returned results by status, and open read-only details. Loading, no-results, failure, and retry states are distinct. |
| [Shopping list](../use-cases/UC05-manage-shopping-list.md) | An authenticated user can load fresh entries, open product assessments, edit quantities from 1 to 999, remove entries, and clear the list. The backend remains authoritative for ownership, eligibility, and persistence. |

## Application Structure

[App.jsx](../../frontend/src/App.jsx) owns workflow state, navigation, authentication dialogs, request progress, notices, and error presentation. [api.js](../../frontend/src/api.js) handles requests, session and Cross-Site Request Forgery ([CSRF](../Glossary.md#csrf)) tokens, image constraints, and [JSON](../Glossary.md#json) request bodies. Page components live under [frontend/src/pages](../../frontend/src/pages/) and shared controls and dialogs under [frontend/src/components](../../frontend/src/components/).

The application fetches shopping-list data when an authenticated user opens the list and fetches stored assessments when an Admin opens the admin view. Failed reads clear prior results so stale records are not presented as current. Signing out clears protected workflow state and returns to product checking.

The shell includes a keyboard skip link, a focusable main region, request progress, an accessibility busy state, and disabled navigation during requests. Status remains understandable without color, image selection uses a keyboard-accessible button, long names wrap, and service errors offer retry where the action can be repeated.

## Responsive Layout

Below 1200 pixels, navigation moves to a full-width row and stored assessments use a compact list. Wider layouts use inline navigation and an assessment table. Search actions stack on phones. Shopping-list quantity controls occupy a separate row on phones and tablets. Ingredient review and assessment metadata use tablet columns where space allows.

The save dialog fills the screen below 600 pixels. Account and save dialogs respect the dynamic viewport height; forms scroll while their actions remain available. Containers and footer actions include safe-area padding. The responsive component tests simulate widths of 320, 390, 768, 1024, and 1440 pixels. They verify component behavior and state preservation, not rendered geometry or pixel-level overflow.

## Implemented [UI](../Glossary.md#ui) Captures

Desktop captures use a 1440 × 1000 viewport. Mobile captures use 390 × 844, with longer screens continuing vertically.

- [Product check](mockups/check-desktop.png) and [mobile product check](mockups/check-mobile.png)
- [Search results](mockups/results-desktop.png) and [no results](mockups/empty-desktop.png)
- [Assessment](mockups/assessment-desktop.png) and [mobile assessment](mockups/assessment-mobile.png)
- [Stored Halal assessment](mockups/halal-desktop.png) and [temporary assessment](mockups/temporary-desktop.png)
- [Image selection](mockups/image-desktop.png), [ingredient review](mockups/review-desktop.png), and [mobile ingredient review](mockups/review-mobile.png)
- [Explicit save](mockups/save-desktop.png) and [mobile explicit save](mockups/save-mobile.png)
- [Shopping list](mockups/list-desktop.png) and [mobile shopping list](mockups/list-mobile.png)
- [Admin review](mockups/admin-desktop.png) and [mobile admin review](mockups/admin-mobile.png)
- [Sign-in dialog](mockups/account-desktop.png)

The captures contain deterministic illustrative product data and do not imply a real verdict for a commercial product. They can be regenerated from the running frontend with [capture-doc-mockups.mjs](../../frontend/scripts/capture-doc-mockups.mjs); the script intercepts [API](../Glossary.md#api) requests locally and does not write application data.

## Verification Boundary

The frontend test suites cover [API](../Glossary.md#api) helpers, core component workflows, accessibility-oriented interactions, responsive branches, and browser journeys. The browser suite in [demo.spec.js](../../frontend/tests/demo.spec.js) exercises the compiled frontend against the local demo [API](../Glossary.md#api) and PostgreSQL when Chrome is available. Automated component checks cannot establish visual fidelity or the absence of pixel-level overflow; those require a successful browser run and visual review.
