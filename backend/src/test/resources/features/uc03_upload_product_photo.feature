# Product examples and verdicts below are synthetic test fixtures, not real certifications.
@uc03
Feature: Upload a product packaging photo
  As a user
  I want to upload a photo of packaged food
  So that the product information can be prepared for a halal assessment

  Background:
    Given the EatingHalal application is available
    And the OCR engine is available

  Scenario: Extract canonical product data from a valid photo
    Given the user has a valid product packaging image with readable information
    When the user uploads the product packaging image
    Then the system validates the image file
    And the system extracts text and confidence scores from the image
    And the system structures the available product information
    And the system prepares canonical product data for the halal assessment pipeline

  Scenario: Reject an invalid image and accept a replacement
    Given the user has selected an unsupported or corrupted image file
    When the user uploads the product packaging image
    Then the system returns an invalid-image error
    When the user uploads a valid replacement product packaging image
    Then the system validates the replacement image file

  Scenario: Request a clearer photo when text cannot be read reliably
    Given the user has selected a valid but unreadable product packaging image
    When the user uploads the product packaging image
    Then the system informs the user that the photo cannot be read reliably
    And the system asks the user to upload another product photo

  Scenario: Continue when optional product details are missing
    Given the user has uploaded a readable product packaging image with ingredients only
    When the system structures the extracted product information
    Then the system treats the ingredients as sufficient required information
    And the system permits assessment without other product details

  Scenario: Save a complete image-derived product only on explicit request
    Given the user is signed in to save a product
    When the user explicitly saves a complete image product submission
    Then the system persists the product, assessment and required product images
    And the saved images are available as a gallery and full-size views

  Scenario: Reject an incomplete explicit save without retaining data
    Given the user is signed in to save a product
    When the user attempts to save an incomplete image product submission
    Then the system rejects the save and stores no image-derived product data

  Scenario: Reject a valid image in an unsupported format
    Given the user has selected a valid image in an unsupported format
    When the user uploads the unsupported packaging image
    Then the system rejects the unsupported image format