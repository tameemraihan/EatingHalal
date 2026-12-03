package com.eatinghalal;

import static org.junit.jupiter.api.Assertions.*;

import com.eatinghalal.integration.LanguageModelClient;
import com.eatinghalal.integration.OcrClient.TextLine;
import com.eatinghalal.service.CanonicalProductData;
import com.eatinghalal.service.LanguageModelPipeline;
import com.eatinghalal.model.Product;
import com.eatinghalal.model.HalalAssessment;
import com.eatinghalal.web.ApiModels.AssessmentView;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;

class LanguageModelPipelineTest {
  @Test
  void retriesInvalidStructuringOutputAndAcceptsGroundedJson() {
    AtomicInteger calls = new AtomicInteger();
    LanguageModelClient model =
        (operation, system, user, schema) ->
            calls.getAndIncrement() == 0
                ? "{\"unexpected\":true}"
                : """
                  {
                    "productName": {"value": "", "evidence": "", "confidence": 0},
                    "ingredients": {"value": "oats, salt",
                      "evidence": "Ingredients: oats, salt", "confidence": 0.91},
                    "manufacturer": {"value": "", "evidence": "", "confidence": 0},
                    "manufacturerAddress": {"value": "", "evidence": "",
                      "confidence": 0},
                    "countryOfOrigin": {"value": "", "evidence": "", "confidence": 0},
                    "formattedText": "Ingredients: oats, salt",
                    "uncertainFragments": []
                  }
                  """;
    LanguageModelPipeline pipeline = new LanguageModelPipeline(model, new ObjectMapper());

    var result = pipeline.structure(List.of(new TextLine("Ingredients:oats,salt", 0.91)));

    assertEquals(2, calls.get());
    assertEquals("oats, salt", result.ingredients().value());
    assertEquals("Ingredients: oats, salt", result.formattedText());
    assertEquals("Ingredients:oats,salt", result.rawText());
    assertTrue(result.missingFields().isEmpty());
  }

  @Test
  void acceptsSchemaValidAssessmentEvidenceDespiteSourceWordingMismatch() {
    AtomicInteger calls = new AtomicInteger();
    LanguageModelClient model =
        (operation, system, user, schema) -> {
          calls.incrementAndGet();
          return """
              {
                "verdict": "Haram",
                "reasoning": "Pork was identified.",
                "flaggedIngredients": [{"ingredient": "pork",
                  "classification": "PROHIBITED", "evidence": "pork"}],
                "confidence": 0.99,
                "limitations": "Best-shot screening.",
                "formattedIngredients": "Oats, water, salt."
              }
              """;
        };
    LanguageModelPipeline pipeline = new LanguageModelPipeline(model, new ObjectMapper());
    CanonicalProductData product =
        new CanonicalProductData("Oats", "", "", "", "oats, water, salt", "", "test");

    var result = pipeline.assess(product);

    assertEquals("Haram", result.verdict());
    assertEquals(1, calls.get());
    assertEquals("Oats, water, salt.", result.formattedIngredients());
    var view = AssessmentView.ephemeral(product, "", result);
    assertEquals("Oats, water, salt.", view.formattedIngredients());
    assertEquals("oats, water, salt", view.product().ingredients());
  }

  @Test
  void rejectsMissingOrBlankFormattedIngredientsAfterOneRetry() {
    for (String field : List.of("", ", \"formattedIngredients\": \"\"")) {
      AtomicInteger calls = new AtomicInteger();
      LanguageModelClient model =
          (operation, system, user, schema) -> {
            calls.incrementAndGet();
            assertTrue(schema.get("properties").has("formattedIngredients"));
            return "{\"verdict\":\"Halal\",\"reasoning\":\"No concerns.\","
                + "\"flaggedIngredients\":[],\"confidence\":0.9,\"limitations\":\"Screening only.\""
                + field
                + "}";
          };
      var pipeline = new LanguageModelPipeline(model, new ObjectMapper());
      var product = new CanonicalProductData("Oats", "", "", "", "oats, salt", "", "test");
      assertThrows(
          LanguageModelPipeline.InvalidModelOutputException.class, () -> pipeline.assess(product));
      assertEquals(2, calls.get());
    }
  }

  @Test
  void readsLegacyStoredAssessmentWithoutLosingMetadata() {
    var product = new Product("Oats", "", "", "oats,salt", "", "test", "", null);
    var stored =
        new HalalAssessment(
            product, 1, "Halal", "No concerns.", "", "legacy",
            """
            {"verdict":"Halal","reasoning":"No concerns.","flaggedIngredients":[],
             "confidence":0.9,"limitations":"Screening only."}
            """);
    var view = AssessmentView.from(stored, new ObjectMapper());
    assertEquals("oats,salt", view.formattedIngredients());
    assertEquals(0.9, view.confidence());
    assertEquals("Screening only.", view.limitations());
    assertTrue(view.persisted());
  }

  @Test
  void acceptsOcrEvidenceWithRepairedSpacingButStillGroundedWords() {
    LanguageModelClient model =
        (operation, system, user, schema) ->
            """
              {
                "productName": {"value": "", "evidence": "", "confidence": 0},
                "ingredients": {
                  "value": "whole fresh potatoes, sliced and cooked in lard with salt added",
                  "evidence": "INGREDIENTS: Whole fresh potatoes, sliced and cooked in lard with salt added",
                  "confidence": 0.94
                },
                "manufacturer": {"value": "", "evidence": "", "confidence": 0},
                "manufacturerAddress": {"value": "", "evidence": "", "confidence": 0},
                "countryOfOrigin": {"value": "", "evidence": "", "confidence": 0},
                "formattedText": "Ingredients: whole fresh potatoes, sliced and cooked in lard with salt added",
                    "uncertainFragments": []
              }
              """;
    LanguageModelPipeline pipeline = new LanguageModelPipeline(model, new ObjectMapper());

    var result =
        pipeline.structure(
            List.of(
                new TextLine(
                    "INGREDIENTS:Whole fresh potatoes,sliced andcooked in lardwith salt added",
                    0.94)));

    assertTrue(result.ingredients().value().contains("cooked in lard"));
  }

  @Test
  void acceptsSchemaValidStructuredEvidenceDespiteOcrWordingMismatch() {
    AtomicInteger calls = new AtomicInteger();
    LanguageModelClient model =
        (operation, system, user, schema) -> {
          calls.incrementAndGet();
          return """
            {
              "productName": {"value": "", "evidence": "", "confidence": 0},
              "ingredients": {"value": "pork gelatine",
                "evidence": "Ingredients include pork gelatine", "confidence": 0.9},
              "manufacturer": {"value": "", "evidence": "", "confidence": 0},
              "manufacturerAddress": {"value": "", "evidence": "", "confidence": 0},
              "countryOfOrigin": {"value": "", "evidence": "", "confidence": 0},
              "formattedText": "Ingredients: pork gelatine",
                    "uncertainFragments": []
            }
            """;
        };
    LanguageModelPipeline pipeline = new LanguageModelPipeline(model, new ObjectMapper());

    var result =
        pipeline.structure(List.of(new TextLine("Ingredients: oats, water, salt", 0.9)));

    assertEquals("pork gelatine", result.ingredients().value());
    assertEquals(1, calls.get());
  }
}
