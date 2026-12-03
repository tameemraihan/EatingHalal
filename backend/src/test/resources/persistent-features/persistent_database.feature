@persistent-safe
Feature: Verify the application against the persistent PostgreSQL database without modifying it

  Background:
    Given the persistent application schema is available

  Scenario: Search without importing a product
    When the user performs a search guaranteed not to import data
    Then the search returns without changing persistent product data

  Scenario: Inspect supported image input options
    When the user checks the supported photo input options
    Then JPEG PNG and WebP are offered without requiring a camera

  Scenario: Produce a temporary assessment
    When the user requests a temporary image-derived assessment
    Then the temporary assessment is returned without persistence

  Scenario: Deny anonymous access to protected resources
    When an anonymous user requests protected persistent resources
    Then access is denied without changing persistent data
