# Product examples and verdicts below are synthetic test fixtures, not real certifications.
@uc01
Feature: Search for a product
  As a user
  I want to search for a packaged food product by name
  So that I can select the product whose halal status I want to view

  Background:
    Given the EatingHalal application is available

  Scenario: Display matching products from available product sources
    Given the hosted database contains a product named "Haribo Goldbears"
    And an available external product source contains a product named "Haribo Goldbears"
    When the user searches for "Haribo Goldbears"
    Then the system displays the matching products
    And the results include both stored and external matches
    And each result includes its product name
    And each result includes available manufacturer or package information

  Scenario: Offer photo upload when no product matches
    Given no available product source contains a product matching "Unknown Snack"
    When the user searches for "Unknown Snack"
    Then the system informs the user that no matching product was found
    And the system offers the user the option to upload a product packaging photo

  Scenario: Start product photo upload after an unsuccessful search
    Given no available product source contains a product matching "Unknown Snack"
    When the user searches for "Unknown Snack"
    And the user chooses to upload a product packaging photo
    Then the product packaging photo upload flow is started


  Scenario: Import an external result when no local product matches
    Given an available external product source contains a product named "External Only Oat"
    When the user searches for "External Only Oat"
    Then the system displays the matching products
    And the imported product is persisted with its source
    And the imported product retains its display image link

  Scenario: Keep the complete external catalogue visible on a repeated search
    Given an available external product source contains products named "Milk Drink" and "Dairy Choice"
    When the user searches for "Milk"
    And the user requests the halal status for the external result "Milk Drink"
    And the user repeats the search for "Milk"
    Then both external products remain visible
    And the external result "Milk Drink" retains its stored assessment

  Scenario: Normalise whitespace and letter case in product search
    Given the hosted database contains a product named "Haribo Goldbears"
    When the user searches for "  hArIbO gOlDbEaRs  "
    Then the system displays the matching products
    And the search results include the product "Haribo Goldbears"