# Use-Case Documentation

This directory contains the use-case specifications for EatingHalal. Each file covers one use case: its description, flow of events, special requirements, preconditions, postconditions, and extension points. Activity diagrams and PlantUML sources are in [`../assets/`](../assets/).

## Use Cases

| [ID](../Glossary.md#id) | Use Case | Status |
|---|---|---|
| [UC01](UC01-search-product.md) | Search for a Product | Implemented |
| [UC02](UC02-view-halal-status.md) | View Halal Status of a Product | Implemented |
| [UC03](UC03-upload-product-photo.md) | Upload Product Packaging Photo | Implemented |
| [UC04](UC04-manage-stored-halal-assessment-results.md) | Manage Stored Halal Assessment Results (Admin) | Implemented |
| [UC05](UC05-manage-shopping-list.md) | Manage Shopping List | Implemented |

## Naming Convention

Files follow the pattern:

```
UC<NN>-<kebab-case-use-case-name>.md
```

Assets (PlantUML source and rendered [PNG](../Glossary.md#png)) follow the same base name and live in:

```
docs/assets/plantuml-code/UC<NN>-<kebab-case-use-case-name>.puml
docs/assets/images/UC<NN>-<kebab-case-use-case-name>.png
```
