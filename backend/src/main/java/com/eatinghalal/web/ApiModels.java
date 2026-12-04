package com.eatinghalal.web;

import com.eatinghalal.model.*;
import com.eatinghalal.service.LanguageModelPipeline.FlaggedIngredient;
import com.eatinghalal.service.LanguageModelPipeline.HalalDecision;
import com.eatinghalal.service.CanonicalProductData;
import com.eatinghalal.service.LanguageModelPipeline;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;

public final class ApiModels {
  private ApiModels() {}

  public record ProductView(
      UUID id,
      String name,
      String brand,
      String packageDescription,
      String ingredients,
      String labels,
      String source,
      String manufacturerAddress,
      String countryOfOrigin,
      String sourceUrl,
      String imageUrl,
      Instant retrievedAt,
      String barcode) {
    public static ProductView from(Product product) {
      return new ProductView(
          product.id,
          product.name,
          product.brand,
          product.packageDescription,
          product.ingredients,
          product.labels,
          product.source,
          product.manufacturerAddress,
          product.countryOfOrigin,
          product.sourceUrl,
          product.imageUrl,
          product.retrievedAt,
          product.barcode);
    }
  }

  public record SearchResult(
      List<ProductView> products, boolean photoUploadOffered, String sourceMessage) {}

  public record ProductImageView(String role, String url) {}

  public record AssessmentView(
      UUID id,
      ProductView product,
      String verdict,
      String justification,
      List<FlaggedIngredient> flaggedIngredients,
      double confidence,
      String limitations,
      int version,
      String evaluatorVersion,
      Instant assessedAt,
      boolean persisted,
      String formattedIngredients) {
    public static AssessmentView from(HalalAssessment assessment, ObjectMapper json) {
      HalalDecision decision;
      try {
        decision = json.readValue(assessment.modelOutput, HalalDecision.class);
      } catch (Exception exception) {
        decision =
            new HalalDecision(
                assessment.verdict,
                assessment.justification,
                List.of(),
                0,
                "This stored assessment does not include structured model metadata.",
                null);
      }
      return new AssessmentView(
          assessment.id,
          ProductView.from(assessment.product),
          assessment.verdict,
          assessment.justification,
          decision.flaggedIngredients(),
          decision.confidence(),
          decision.limitations(),
          assessment.version,
          assessment.evaluatorVersion,
          assessment.assessedAt,
          true,
          decision.formattedIngredients() == null || decision.formattedIngredients().isBlank()
              ? assessment.product.ingredients
              : decision.formattedIngredients());
    }

    public static AssessmentView ephemeral(
        CanonicalProductData canonical, String description, HalalDecision decision) {
      String name =
          canonical.productName() == null || canonical.productName().isBlank()
              ? "Unidentified packaged product"
              : canonical.productName().trim();
      ProductView product =
          new ProductView(
              null,
              name,
              canonical.manufacturer(),
              description == null ? "" : description.trim(),
              canonical.ingredients(),
              canonical.certifications(),
              "Uploaded packaging image (not saved)",
              canonical.manufacturerAddress(),
              canonical.countryOfOrigin(),
              "",
              "",
              Instant.now(),
              null);
      return new AssessmentView(
          null,
          product,
          decision.verdict(),
          decision.reasoning(),
          decision.flaggedIngredients(),
          decision.confidence(),
          decision.limitations(),
          0,
          LanguageModelPipeline.ASSESSMENT_VERSION,
          Instant.now(),
          false,
          decision.formattedIngredients());
    }
  }

  public record EntryView(
      UUID id,
      ProductView product,
      int quantity,
      String verdict,
      boolean needsReview,
      Instant addedAt) {}

  public record AddEntry(@NotNull UUID productId, @Min(1) @Max(999) int quantity) {}

  public record ChangeQuantity(@Min(1) @Max(999) int quantity) {}

  public record ExtractedField(String value, double confidence, String evidence) {}

  public record PhotoExtractionView(
      ExtractedField productName,
      ExtractedField ingredients,
      ExtractedField manufacturer,
      ExtractedField manufacturerAddress,
      ExtractedField countryOfOrigin,
      String rawText,
      List<String> missingFields,
      List<String> uncertainFragments,
      boolean requiresConfirmation,
      String formattedText) {}

  public record PhotoConfirmation(
      @Size(max = 300) String productName,
      @Size(max = 300) String manufacturer,
      @NotBlank @Size(max = 10000) String ingredients,
      @Size(max = 500) String manufacturerAddress,
      @Size(max = 100) String countryOfOrigin) {}
}
