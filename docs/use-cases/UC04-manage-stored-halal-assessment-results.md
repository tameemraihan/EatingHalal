# Use-Case Specification: Manage Stored Halal Assessment Results

## Table of Contents

1. [Brief Description](#1-brief-description)
2. [Flow of Events](#2-flow-of-events)
   - [2.1 Basic Flow](#21-basic-flow)
   - [2.2 Alternative Flows](#22-alternative-flows)
     - [2.2.1 No Matching Assessments Found](#221-no-matching-assessments-found)
     - [2.2.2 Refine Search](#222-refine-search)
     - [2.2.3 No Assessment Selected](#223-no-assessment-selected)
   - [Activity Diagram](#activity-diagram)
3. [Special Requirements](#3-special-requirements)
   - [3.1 Access Control](#31-access-control)
   - [3.2 Search and Filtering](#32-search-and-filtering)
   - [3.3 Assessment Detail](#33-assessment-detail)
4. [Preconditions](#4-preconditions)
5. [Postconditions](#5-postconditions)
6. [Extension Points](#6-extension-points)
   - [6.1 Assessment Review Complete](#61-assessment-review-complete)

## 1. Brief Description

An **Admin** reviews previously stored halal assessment results. The Admin opens the stored assessments, searches by product name, optionally filters the returned results by status, and selects one assessment to view its product details, halal status, and justification. If no assessment matches the product-name query and selected status, the system informs the Admin. The Admin may refine the search and repeat the query. This use case does not edit or delete assessments.

**Primary actor:** Admin<br>
**Trigger:** The Admin needs to find and review a stored halal assessment.

## 2. Flow of Events

### 2.1 Basic Flow

1. The Admin opens the stored assessments.
2. The system retrieves up to 30 recent assessments matching the current product-name query from the assessment-results database. The initial query is empty.
3. The system displays the returned assessments, a product-name search field, and a status filter.
4. The Admin enters a product-name query and selects a status or all statuses.
5. The system queries stored assessments by product name and filters the returned results by the selected status in the interface.
6. The system displays the matching assessments.
7. The Admin reviews the results.
8. The Admin selects a stored assessment.
9. The system retrieves the selected stored assessment from the assessment-results database.
10. The system prepares the product details, halal status, and justification.
11. The system displays the stored assessment to the Admin.
12. The use case ends.

### 2.2 Alternative Flows

#### 2.2.1 No Matching Assessments Found

At [step 5 of the basic flow](#21-basic-flow), no stored assessment matches the product-name query and selected status.

1. The system displays a no-results message.
2. The Admin reviews the message.
3. The flow continues at [step 7 of the basic flow](#21-basic-flow).

#### 2.2.2 Refine Search

After [step 7 of the basic flow](#21-basic-flow), the Admin chooses to refine the search.

1. The Admin updates the product-name query or status filter.
2. The flow resumes at [step 5 of the basic flow](#21-basic-flow).

#### 2.2.3 No Assessment Selected

After [step 7 of the basic flow](#21-basic-flow), the Admin does not select an assessment.

1. The system ends the use case without displaying an individual stored assessment.

### Activity Diagram

![Activity Diagram](../assets/images/UC04-manage-stored-halal-assessment-results.png)

[PlantUML source](../assets/plantuml-code/UC04-manage-stored-halal-assessment-results.puml) | [Cucumber feature](../../backend/src/test/resources/features/uc04_manage_stored_halal_assessment_results.feature)

## 3. Special Requirements

### 3.1 Access Control

Only authorised Admin users shall be able to open, search, and view stored assessment results.

### 3.2 Search and Filtering

The backend shall return at most 30 assessments whose product names contain the supplied text, ordered by assessment time from newest to oldest. The interface shall apply the selected Halal, Haram, Mashbooh, Unknown, or all-status filter to those returned results.

### 3.3 Assessment Detail

For a selected assessment, the system shall display the associated product details, halal status, and justification.

## 4. Preconditions

1. The Admin is authorised to access stored halal assessment results.
2. The assessment-results database is available.
3. At least one stored assessment may exist; if none exist or none match the criteria, the system follows the no-results flow.

## 5. Postconditions

1. The Admin has either viewed a selected stored assessment or received a no-results message.
2. No stored assessment is changed by this use case.

## 6. Extension Points

### 6.1 Assessment Review Complete

After the system displays a stored assessment, the Admin may return to the stored-assessment list. No correction, deletion, or other administrative extension is implemented.
