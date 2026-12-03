# Frontend design review

The replacement frontend starts from the documented product journeys. The current application is a prototype and is not the design reference.

## Research

| Reference | Observed content hierarchy | Decision for EatingHalal |
| --- | --- | --- |
| [Yuka](https://yuka.io/en/) | Its product preview identifies the product, presents a prominent assessment, then separates ingredient concerns and positive information. | Put product identity above the verdict. Explain flagged ingredients immediately below it. |
| [Mustakshif](https://www.mustakshif.com/) | Its app previews separate product information, ingredient analysis and supporting evidence. | Distinguish the ingredient assessment from product metadata. Keep manufacturing details secondary. |
| [Open Food Facts](https://world.openfoodfacts.org/) | Product search is distinct from the contribution journey. | Keep checking separate from explicitly saving an image-derived product. |
| [Fig](https://www.figapp.com/) | Access was denied during research. | No design conclusions are attributed to this source. |

These are public website and app-preview observations, not a claim that their authenticated apps were tested. Their branding, illustrations, claims, certification language and barcode workflows are not reproduced.

## Component system

The mockups use actual Material UI components with an unmodified default theme: standard blue primary actions, standard semantic success/warning/error colors, standard typography, spacing and component states. Screen layouts use a readable content width, a compact header and progressive disclosure.

There is no generated imagery. Product icons represent missing product imagery in the design examples. The sample label in the ingredient-review mockup is illustrative design content, not an actual uploaded image.

## Use-case mapping

| Journey | Proposed screens | Requirements |
| --- | --- | --- |
| [Search for a product](../use-cases/UC01-search-product.md) | [Product check](mockups/check-desktop.png), [search results](mockups/results-desktop.png), [no results](mockups/empty-desktop.png) | Name search and image entry visible initially. Results distinguish name, brand and packaging. Image entry is offered again when no product matches. |
| [View halal status](../use-cases/UC02-view-halal-status.md) | [Assessment](mockups/assessment-desktop.png) | Product identity, verdict, justification, ingredient evidence, confidence, limitations and source. |
| [Upload packaging image](../use-cases/UC03-upload-product-photo.md) | [Image selection](mockups/image-desktop.png), [review](mockups/review-desktop.png), [explicit save](mockups/save-desktop.png) | Gallery or camera; JPEG/PNG/WebP; ingredients required; other fields optional; editable review; no persistence unless explicitly saved. Authenticated save requires name, description, front and packaging views, with an optional extra view. |
| [Admin assessment review](../use-cases/UC04-manage-stored-halal-assessment-results.md) | [Admin](mockups/admin-desktop.png) | Read-only list/search/detail. Status filtering applies to retrieved results because the current API supports name search only. |
| [Shopping list](../use-cases/UC05-manage-shopping-list.md) | [Shopping list](mockups/list-desktop.png) | Authenticated ownership, current status, quantity editing, removal, clear and product-detail navigation. |

## Screen inventory

Desktop mockups use a 1440 × 1000 viewport. Mobile mockups use 390 × 844; longer screens continue vertically.

- [Product check, mobile](mockups/check-mobile.png)
- [Assessment, mobile](mockups/assessment-mobile.png)
- [Ingredient review, mobile](mockups/review-mobile.png)
- [Explicit save, mobile](mockups/save-mobile.png)
- [Shopping list, mobile](mockups/list-mobile.png)
- [Admin, mobile](mockups/admin-mobile.png)
- [Sign-in dialog](mockups/account-desktop.png)

The mockups contain illustrative product data. They are design review artifacts, not implemented product functionality or production seed data. The assessment examples do not imply a real verdict for a commercial product.

## Preview and deployment boundary

Run the frontend development server and open /design-preview/. Add ?screen=check, results, assessment, temporary, halal, image, review, save, list, admin, account or empty to inspect a screen.

The preview lives in frontend/design-preview/. It is not imported by frontend/src/main.jsx, and the Vite production entry remains frontend/index.html. Mockup PNGs live under this documentation directory. Neither the preview nor the PNGs belongs in the production bundle. Material UI, its styling dependencies and locally served variable Inter fonts are runtime dependencies of the replacement application. Roboto remains available to the original design preview.

## Replacement implementation

The prototype main module, handwritten stylesheet and custom component module were removed. The replacement uses [App.jsx](../../frontend/src/App.jsx) for composition and workflow state, [api.js](../../frontend/src/api.js) for requests and session tokens, and focused page and dialog components under frontend/src/pages/ and frontend/src/components/. Product information and assessments come from the existing backend endpoints. The application does not import the illustrative design data.

The interface includes processing progress and service errors, client image validation, editable missing ingredients, authentication for saving/list access, required save fields, and current shopping-list statuses. Quantity fields constrain values to 1–999, and backend ownership and persistence checks remain authoritative. Status text remains understandable without color. The admin status filter narrows the retrieved name-search results.

## Mockup verification

The following mockup and implementation evidence was recorded by the previous session. It does not validate the follow-up changes described below.

The designs were rendered with Playwright and Chrome because an integrated browser tool is unavailable. These are browser-rendered component mockups, not image-generated concepts and not a completed API integration.

Visual inspection covered navigation and task order, title and field typography, standard component colors, ingredient/evidence hierarchy, spacing and desktop columns, dialog layout, and mobile wrapping. Initial column collapse and a crowded mobile product header were corrected before the final captures. The mobile admin view retains product, status and review access while the wider summary column is shown on desktop.

The final mockup capture reported a rendered primary heading on every screen, no JavaScript page errors, and no document overflow at the six checked mobile states. The mockups intentionally use sample data, product icons and a sample label. The production interface uses API data and the actual user-selected image during review.

## Implementation comparison

| Comparison | Mockup specification | Browser implementation |
| --- | --- | --- |
| Entry hierarchy | Compact product search and visible image entry; no marketing hero | Same task order and entry actions |
| Typography | Default Material UI Roboto and standard heading/field sizes | Same local font and default component theme |
| Palette | Standard blue primary actions and semantic status colors | Same default palette; no custom branding colors |
| Containers and spacing | 920-pixel check surface, 1152-pixel content area, desktop assessment/review columns | Same widths, spacing and responsive columns |
| Mobile | Both entry actions visible, wrapping product identity, scrollable save dialog | Verified at 390 × 844; no document overflow |
| Evidence hierarchy | Product identity, verdict, explanation, ingredients, supporting metadata | Same hierarchy with actual backend values |
| Interaction | Explicit saving after assessment and account access for list operations | Live endpoint flow verified; zero save requests before opt-in, one on explicit submission |

The initial selected navigation text and singular list count were corrected. Intentional differences from the sample mockups are backend-provided evidence and limitations, product information and assessment date, external-data attribution, required-field markers, and a visible optional-extra-image control in the save dialog. Product icons are used because the product API does not provide a displayable product image URL. No generated or stock imagery is needed.

The production build excludes the design-preview entry and mockup PNGs. The browser suite is [demo.spec.js](../../frontend/tests/demo.spec.js); it exercises the compiled frontend against the running local demo backend, including actual image extraction and model assessment. These checks do not substitute for the separate PostgreSQL Cucumber suites or a production load test.

## Follow-up source review

The replacement was reviewed against all five documented use cases and the existing backend response models. The component theme, primary screen hierarchy and existing mockups remain the design reference. No additional images were generated or inspected during this review.

| Journey | Source review and follow-up changes |
| --- | --- |
| [Product search](../use-cases/UC01-search-product.md) | Name search and label-image entry remain visible. A new search clears its previous results so a failed request cannot leave old matches under a new query. |
| [Assessment](../use-cases/UC02-view-halal-status.md) | Verdict, justification, flagged ingredients, confidence, limitations and source are displayed. Navigation reflects whether the assessment came from checking, the shopping list or admin review. Signing out clears the current assessment. |
| [Packaging image](../use-cases/UC03-upload-product-photo.md) | Ingredients remain editable and required; metadata is optional until explicit authenticated saving. File selection now uses a keyboard-accessible button connected to the file input. |
| [Admin review](../use-cases/UC04-manage-stored-halal-assessment-results.md) | Loading waits for sign-in to release the request lock. Failed reads clear previous records and offer retry. Table headings and review buttons have accessible names; long names wrap within the mobile columns. Status filtering still operates on retrieved name-search results. |
| [Shopping list](../use-cases/UC05-manage-shopping-list.md) | Opening the list fetches current entries. Loading and failed reads have distinct states; a failed read displays neither stale entries nor an empty-list claim. Retry is available. Quantity controls retain the 1–999 limits. |

The shell includes a keyboard skip link, main-region busy state and heading focus after navigation. Navigation controls are disabled during requests. Header account names are truncated when necessary, and list product names wrap. These are source-level changes; browser layout and accessibility behavior still require verification.

The [browser suite](../../frontend/tests/demo.spec.js) now includes regression cases for fresh list data, invalid quantities, read-failure recovery, admin deep-link sign-in, keyboard file selection and 320/390/1440-pixel layouts. The outage case intercepts only a frontend read response; normal CRUD still uses the real backend and PostgreSQL. Routine UI screenshot captures were removed. The remaining label screenshot creates an OCR input inside the test and is not loaded into the assistant conversation. Videos are retained only for failed tests.

Validation: the final production frontend build, browser-test syntax check and Git whitespace check pass. The latest build is served by a local demo using a separate real PostgreSQL data directory, and its root URL returns HTTP 200. The attempted browser suite could not launch Chrome inside the sandbox, so its five cases have not validated these changes. Further browser launches were stopped at the user's request. No final screenshot comparison, mobile rendering check or successful browser regression run is claimed for this follow-up. Backend source was unchanged; the backend acceptance suites were not rerun.

The review address is http://127.0.0.1:8080. Public deployment is outside this UI work; the changes are tracked in Git.

## Ingredient presentation

The classroom notice was removed from the app shell at the user's request. The assessment model now returns `formattedIngredients`: a readable plain-text copy of the reviewed ingredient list with consistent spacing, punctuation and capitalization. The prompt instructs the model to preserve ingredient order, compound groupings, percentages, allergen declarations and uncertainty, without adding ingredients or assessment commentary. The response must contain non-empty display text within the ingredient length limit.

The assessment API supplies this field for temporary and stored results. “Ingredients on the label” prefers the formatted text and preserves its line breaks. The original `product.ingredients` and assessment evidence remain unchanged. Existing stored assessments without the new field fall back to their existing ingredient text; viewing them does not trigger a new assessment.

Validation covers formatted-text responses for temporary and explicitly saved products, rejection of missing/blank formatted text, and legacy stored-response compatibility. All 40 backend tests, including all 28 Cucumber scenarios against isolated real PostgreSQL, pass. The frontend production build also passes. No browser or image inspection was used for this change.

## OCR reconstruction and copy cleanup

The repeated required-field and saving explanations were removed from the image and assessment screens and the save dialog. File-format requirements, actionable errors and assessment evidence remain visible.

OCR structuring now defaults to the same configured assessment model, with an explicit reconstruction prompt: join wrapped lines within columns, repair supported spelling/spacing errors, preserve compound ingredients and separate nutrition and warnings. It returns a cleaned ingredient value and a full-label plain-text field, formattedText. The review accordion displays that full-label text. Original detector text is retained in the response for comparison; it is not the default displayed label text.

The model completion limit was increased to accommodate the full label and complete assessment output. Provider responses explicitly truncated by the token limit are rejected. Incomplete ingredient names and damaged group boundaries must be reported as uncertain rather than silently completed. Existing model overrides remain supported.

A live text-only check used the supplied damaged ingredient fragments and synthetic nutrition blocks. It recovered skim milk, cocoa butter, soy lecithin and carnauba wax, kept nutrition outside the ingredient field, preserved the test nutrition numbers in the full-label text, and marked the incomplete reduced fragment as uncertain. This verifies that example; it does not establish that every OCR error can be recovered. No image was generated or inspected, and no browser was launched. The frontend build and all 40 backend tests, including the 28 PostgreSQL Cucumber scenarios, pass after these changes.

## Typography and verdict presentation

The current interface supersedes the earlier mockups' default Roboto typography. The [shared theme](../../frontend/src/theme.js) prioritizes Apple’s native system fonts on Apple devices, followed by locally bundled variable Inter for other devices, with system-font fallbacks if loading fails. Weights, tracking, optical sizing and text rendering are tuned toward San Francisco’s appearance. The root size is 125% of the browser's preferred base, equivalent to 20px under the standard 16px setting. Body text is 1rem, secondary text and captions are 0.9rem, and assessment labels such as Confidence, Evidence source, Assessed and Limitations are 1rem bold. Headings use relative, fluid sizes; navigation, buttons, table text and chips scale from the same base. Production no longer imports the bundled Roboto font files.

The assessment verdict appears as large colored text without an alert container or explanatory subtitle. The temporary-result chip, source suffix “(not saved)” and footer tagline were removed. The stored-assessment chip remains for stored results. Verdict colors use vibrant green, red, amber and blue; the written verdict remains visible independently of color.

The frontend production build, test-file syntax and Git whitespace checks pass. The latest build is served at the local review address and returns HTTP 200. No browser or image inspection was performed for these presentation changes; visual and responsive verification remains outstanding. Backend code was unchanged for this update.

Inter supports continuous weights and optical sizing; the Latin font is preloaded and additional character subsets are served locally as needed. The frontend production build and whitespace checks pass, and the preloaded font URL returns HTTP 200 with the font/woff2 content type. No browser or image inspection was performed.

Typography weights were increased throughout: body text and captions use weight 500, controls and supporting titles use 600, and headings and assessment labels use 700. Sizes and spacing are unchanged. The frontend build passes; no browser was launched.

## Mobile and tablet layouts

The current layouts preserve the approved native Apple/Inter typography, text weights and verdict colors. Below 1200px, navigation occupies its own full-width row and admin assessments use a compact list with review actions. Desktop retains inline navigation and the assessment table. Phone search fields and actions stack; shopping-list quantity controls occupy a separate row below product details on phones and tablets. Long product names and status chips wrap.

The save form fills the screen below 600px, with scrollable fields and a persistent action area. Both account and save dialogs are bounded by the dynamic viewport height. Safe-area gutters and footer/action padding accommodate device insets. Buttons, icon buttons and primary product/detail links have a minimum 44px touch height. Ingredient review uses compact step labels, a shorter phone image preview and tablet columns; assessment metadata uses two columns on tablets. The shell follows the available viewport height without a fixed header-height subtraction.

Validation: frontend lint, all 16 tests with coverage, the production build and Git whitespace checks pass. The [responsive tests](../../frontend/tests/unit/responsive.test.jsx) simulate media queries at 320, 390, 768, 1024 and 1440px to check navigation, admin review and save-form edits surviving a phone-to-tablet resize. These jsdom tests validate behavior, not rendered geometry or pixel-level overflow. The [browser suite](../../frontend/tests/demo.spec.js) has corresponding tablet viewport expectations but was not run. No browser was launched and no images were used. Visual verification remains outstanding; backend code is unchanged. Changes remain local for review.
