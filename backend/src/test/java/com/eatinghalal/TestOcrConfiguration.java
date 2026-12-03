package com.eatinghalal;

import com.eatinghalal.integration.OcrClient;
import com.eatinghalal.integration.LanguageModelClient;
import com.eatinghalal.integration.LanguageModelClient.Operation;
import com.eatinghalal.service.CanonicalProductData;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;

@TestConfiguration
public class TestOcrConfiguration {
  public static final AtomicReference<List<OcrClient.TextLine>> OCR_LINES =
      new AtomicReference<>(defaultOcrLines());

  public static void resetOcrLines() {
    OCR_LINES.set(defaultOcrLines());
  }

  private static List<OcrClient.TextLine> defaultOcrLines() {
    return List.of(
        new OcrClient.TextLine("Example Oat Biscuits", 0.96),
        new OcrClient.TextLine("Ingredients: oats, sugar, sunflower oil", 0.95),
        new OcrClient.TextLine("Manufacturer: Example Foods GmbH", 0.94),
        new OcrClient.TextLine("Example Street 1, Berlin", 0.92),
        new OcrClient.TextLine("Country of origin: Germany", 0.95));
  }

  @Bean
  OcrClient controlledOcrClient() {
    return (image, extension) -> OCR_LINES.get();
  }

  @Bean
  @Primary
  LanguageModelClient controlledLanguageModelClient(ObjectMapper json) {
    return (operation, systemPrompt, userPrompt, responseSchema) -> {
      try {
        if (operation == Operation.STRUCTURE_PACKAGING) {
          boolean full = userPrompt.contains("Example Oat Biscuits");
          Map<String, Object> output =
              Map.of(
                  "productName",
                      field(
                          full ? "Example Oat Biscuits" : "",
                          full ? "Example Oat Biscuits" : "",
                          full ? 0.96 : 0),
                  "ingredients",
                      field(
                          full ? "oats, sugar, sunflower oil" : "flour, water, salt",
                          full
                              ? "Ingredients: oats, sugar, sunflower oil"
                              : "Ingredients: flour, water, salt",
                          full ? 0.95 : 0.93),
                  "manufacturer",
                      field(
                          full ? "Example Foods GmbH" : "",
                          full ? "Manufacturer: Example Foods GmbH" : "",
                          full ? 0.94 : 0),
                  "manufacturerAddress",
                      field(
                          full ? "Example Street 1, Berlin" : "",
                          full ? "Example Street 1, Berlin" : "",
                          full ? 0.92 : 0),
                  "countryOfOrigin",
                      field(
                          full ? "Germany" : "",
                          full ? "Country of origin: Germany" : "",
                          full ? 0.95 : 0),
                  "uncertainFragments", List.of(),
                  "formattedText", OCR_LINES.get().stream().map(OcrClient.TextLine::text)
                      .collect(java.util.stream.Collectors.joining(System.lineSeparator())));
          return json.writeValueAsString(output);
        }
        String lowered = userPrompt.toLowerCase(java.util.Locale.ROOT);
        String formattedIngredients =
            json.readValue(
                    userPrompt.substring(userPrompt.indexOf('{')), CanonicalProductData.class)
                .ingredients();
        if (lowered.contains("pork"))
          return decision(
              json,
              "Haram",
              "Explicit pork was identified.",
              "pork",
              "PROHIBITED",
              0.99,
              formattedIngredients);
        if (lowered.contains("gelatine"))
          return decision(
              json,
              "Mashbooh",
              "The source of gelatine is not stated.",
              "gelatine",
              "AMBIGUOUS",
              0.82,
              formattedIngredients);
        return json.writeValueAsString(
            Map.of(
                "verdict", "Halal",
                "reasoning", "No prohibited or source-ambiguous ingredient was identified.",
                "flaggedIngredients", List.of(),
                "confidence", 0.88,
                "limitations", "Best-shot ingredient screening; not a certification.",
                "formattedIngredients", formattedIngredients));
      } catch (Exception exception) {
        throw new IllegalStateException(exception);
      }
    };
  }

  private Map<String, Object> field(String value, String evidence, double confidence) {
    return Map.of("value", value, "evidence", evidence, "confidence", confidence);
  }

  private String decision(
      ObjectMapper json,
      String verdict,
      String reasoning,
      String evidence,
      String classification,
      double confidence,
      String formattedIngredients)
      throws Exception {
    return json.writeValueAsString(
        Map.of(
            "verdict", verdict,
            "reasoning", reasoning,
            "flaggedIngredients",
                List.of(
                    Map.of(
                        "ingredient", evidence,
                        "classification", classification,
                        "evidence", evidence)),
            "confidence", confidence,
            "limitations", "Best-shot ingredient screening; not a certification.",
            "formattedIngredients", formattedIngredients));
  }
}
