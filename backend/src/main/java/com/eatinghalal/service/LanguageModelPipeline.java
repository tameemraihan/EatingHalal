package com.eatinghalal.service;

import com.eatinghalal.integration.LanguageModelClient;
import com.eatinghalal.integration.LanguageModelClient.Operation;
import com.eatinghalal.integration.LanguageModelClient.LanguageModelUnavailableException;
import com.eatinghalal.integration.OcrClient.TextLine;
import com.eatinghalal.web.ApiModels.ExtractedField;
import com.eatinghalal.web.ApiModels.PhotoExtractionView;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.stereotype.Service;

@Service
public class LanguageModelPipeline {
  public static final String ASSESSMENT_VERSION = "llm-halal-assessment-v3";

  private static final String STRUCTURING_PROMPT =
      """
      You structure OCR blocks from food packaging. The OCR can mix columns, remove spaces,
      corrupt characters and interleave nutrition, warnings and ingredients. Reconstruct only
      information supported by the supplied blocks and their coordinates. Separate the ingredient
      list from nutrition facts, legal warnings, barcodes and marketing text. Reassemble wrapped lines
      within each column before interpreting punctuation. A line boundary is not an ingredient
      separator. Repair obvious OCR spelling errors and joined words when the packaging context
      supports the correction. Replace misread separator dots/pipes with appropriate punctuation,
      restore spaces and readable capitalization, and retain nested compound-ingredient groupings.
      For example, adjacent fragments "MILK CHOCOLATE(SUGAR." and "CHOCOLATE.SKIMMILKCOCOA"
      and "BUTTER.LACTOSE.MILKFAT.SOY" and "LECTTHIN.SALTARTIFICIAL AND" and "NATURAL FLAVORS)"
      should read "Milk chocolate (sugar, chocolate, skim milk, cocoa butter, lactose, milk fat, soy
      lecithin, salt, artificial and natural flavors)". Never split "cocoa butter" or "soy lecithin"
      simply because OCR wrapped them across lines. Do not return uppercase detector fragments as
      the ingredients.value. Preserve every supported ingredient, percentage and allergen statement
      in order. Do not silently drop unreadable fragments or complete a familiar recipe from memory;
      retain unresolved wording and put it in uncertainFragments. Do not invent missing
      connections between incomplete fragments: "NIACIN.REDUCED" followed by
      "MODIFIEDSAGOSTARCH" does NOT justify "reduced modified sago starch". Render the incomplete
      token as "[unclear: reduced ...]", flag it in uncertainFragments, and keep the next supported
      ingredient separate. Flag damaged or missing compound-group boundaries rather than pretending
      that inferred parentheses or ingredient attachments are certain. Do not invent missing
      product or manufacturer details. Evidence must copy a short verbatim OCR fragment without
      correcting its spelling; it only needs to support the field and need not repeat the complete
      reconstructed value. Use an empty string and zero confidence when a field is unavailable.
      In formattedText, reconstruct ALL meaningful recognized label text as readable plain text,
      with section headings and line breaks separating ingredients, nutrition, warnings and product
      information. Keep text from different columns in its own section. Preserve numbers, units
      and warnings exactly in meaning. Do not include Markdown, HTML or explanatory commentary.
      Return only schema-valid JSON.
      """;

  private static final String ASSESSMENT_PROMPT =
      """
      You perform a best-shot Islamic dietary ingredient screening, not a certification. Assess only
      the supplied reviewed ingredients. Never invent ingredients, sources, quantities, manufacturing
      facts or certifications. Explicit pork, porcine material, lard, blood or clearly intoxicating
      alcohol is Haram. Ingredients whose animal, microbial, fermentation or processing source matters
      and is not stated are Mashbooh. Use Unknown when OCR corruption or insufficient ingredient detail
      prevents a responsible screening. Use Halal only when the supplied list contains no identified
      prohibited or source-ambiguous ingredient. Haram takes priority over Mashbooh. Every flagged item
      must quote exact evidence from the reviewed ingredients. Explain uncertainty clearly and return
      only schema-valid JSON. In formattedIngredients, provide a readable plain-text version of the
      complete reviewed ingredient list with consistent spacing, punctuation and capitalization.
      Repair obvious joined words and OCR separator artifacts where the reviewed context supports
      them; never merely comma-separate detector line fragments or split compound names across lines.
      Preserve ingredient order, compound-ingredient groupings, percentages, allergen declarations
      and uncertain wording. Do not add, omit, translate or reinterpret ingredients, resolve uncertain
      sources, or add assessment commentary. Use line breaks where they help readability; do not use
      Markdown or HTML. Evidence must still quote the original reviewed input, not this display text.
      """;

  private static final String STRUCTURE_SCHEMA =
      """
      {
        "type": "object",
        "additionalProperties": false,
        "required": ["productName", "ingredients", "manufacturer",
          "manufacturerAddress", "countryOfOrigin", "uncertainFragments", "formattedText"],
        "properties": {
          "productName": {"$ref": "#/$defs/field"},
          "ingredients": {"$ref": "#/$defs/field"},
          "manufacturer": {"$ref": "#/$defs/field"},
          "manufacturerAddress": {"$ref": "#/$defs/field"},
          "countryOfOrigin": {"$ref": "#/$defs/field"},
          "formattedText": {"type": "string"},
          "uncertainFragments": {"type": "array", "items": {"type": "string"},
            "maxItems": 30}
        },
        "$defs": {
          "field": {
            "type": "object",
            "additionalProperties": false,
            "required": ["value", "evidence", "confidence"],
            "properties": {
              "value": {"type": "string"},
              "evidence": {"type": "string"},
              "confidence": {"type": "number", "minimum": 0, "maximum": 1}
            }
          }
        }
      }
      """;

  private static final String ASSESSMENT_SCHEMA =
      """
      {
        "type": "object",
        "additionalProperties": false,
        "required": ["verdict", "reasoning", "flaggedIngredients", "confidence",
          "limitations", "formattedIngredients"],
        "properties": {
          "verdict": {"type": "string",
            "enum": ["Halal", "Haram", "Mashbooh", "Unknown"]},
          "reasoning": {"type": "string"},
          "flaggedIngredients": {
            "type": "array",
            "maxItems": 50,
            "items": {
              "type": "object",
              "additionalProperties": false,
              "required": ["ingredient", "classification", "evidence"],
              "properties": {
                "ingredient": {"type": "string"},
                "classification": {"type": "string",
                  "enum": ["PROHIBITED", "AMBIGUOUS"]},
                "evidence": {"type": "string"}
              }
            }
          },
          "confidence": {"type": "number", "minimum": 0, "maximum": 1},
          "limitations": {"type": "string"},
          "formattedIngredients": {"type": "string"}
        }
      }
      """;

  private final LanguageModelClient model;
  private final ObjectMapper json;
  private final ObjectMapper strictJson;
  private final JsonNode structureSchema;
  private final JsonNode assessmentSchema;

  public LanguageModelPipeline(LanguageModelClient model, ObjectMapper json) {
    this.model = model;
    this.json = json;
    this.strictJson = json.copy().enable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES);
    try {
      this.structureSchema = json.readTree(STRUCTURE_SCHEMA);
      this.assessmentSchema = json.readTree(ASSESSMENT_SCHEMA);
    } catch (Exception exception) {
      throw new IllegalStateException("The language-model response schemas are invalid.", exception);
    }
  }

  public PhotoExtractionView structure(List<TextLine> lines) {
    String rawText =
        lines.stream()
            .map(TextLine::text)
            .reduce((left, right) -> left + System.lineSeparator() + right)
            .orElse("");
    String input;
    try {
      input =
          "OCR blocks in detector order. Use coordinates to resolve mixed columns:\n"
              + json.writeValueAsString(lines);
    } catch (Exception exception) {
      throw new InvalidModelOutputException("OCR blocks could not be prepared for structuring.");
    }

    StructuredPackaging structured = null;
    String failure = "";
    for (int attempt = 0; attempt < 2; attempt++) {
      String prompt =
          attempt == 0
              ? input
              : input + "\nThe previous response failed validation: " + failure + ". Correct it.";
      try {
        String output =
            model.generate(Operation.STRUCTURE_PACKAGING, STRUCTURING_PROMPT, prompt, structureSchema);
        structured = strictJson.readValue(output, StructuredPackaging.class);
        validate(structured, rawText);
        break;
      } catch (LanguageModelUnavailableException exception) {
        throw exception;
      } catch (InvalidModelOutputException exception) {
        structured = null;
        failure = exception.getMessage();
      } catch (Exception exception) {
        structured = null;
        failure = "The response was not valid JSON matching the required structure.";
      }
    }
    if (structured == null)
      throw new InvalidModelOutputException(
          "The model could not produce validated structured product data. " + failure);

    List<String> missing =
        structured.ingredients().value().isBlank() ? List.of("ingredients") : List.of();
    return new PhotoExtractionView(
        structured.productName().toApi(),
        structured.ingredients().toApi(),
        structured.manufacturer().toApi(),
        structured.manufacturerAddress().toApi(),
        structured.countryOfOrigin().toApi(),
        rawText,
        missing,
        structured.uncertainFragments(),
        true,
        structured.formattedText());
  }

  public HalalDecision assess(CanonicalProductData product) {
    if (!product.hasReliableIngredients())
      throw new InsufficientEvidenceException(
          "A confirmed best-shot assessment cannot currently be produced until ingredients are"
              + " provided.");
    String input;
    try {
      input = "Reviewed canonical product data:\n" + json.writeValueAsString(product);
    } catch (Exception exception) {
      throw new InvalidModelOutputException("Product data could not be prepared for assessment.");
    }

    HalalDecision decision = null;
    String failure = "";
    for (int attempt = 0; attempt < 2; attempt++) {
      String prompt =
          attempt == 0
              ? input
              : input + "\nThe previous response failed validation: " + failure + ". Correct it.";
      try {
        String output =
            model.generate(Operation.ASSESS_HALAL, ASSESSMENT_PROMPT, prompt, assessmentSchema);
        decision = strictJson.readValue(output, HalalDecision.class);
        validate(decision);
        break;
      } catch (LanguageModelUnavailableException exception) {
        throw exception;
      } catch (InvalidModelOutputException exception) {
        decision = null;
        failure = exception.getMessage();
      } catch (Exception exception) {
        decision = null;
        failure = "The response was not valid JSON matching the required assessment structure.";
      }
    }
    if (decision == null)
      throw new InvalidModelOutputException(
          "The model could not produce a validated halal assessment. " + failure);
    return decision;
  }

  private void validate(StructuredPackaging output, String rawText) {
    if (output == null
        || output.productName() == null
        || output.ingredients() == null
        || output.manufacturer() == null
        || output.manufacturerAddress() == null
        || output.countryOfOrigin() == null
        || output.uncertainFragments() == null
        || output.formattedText() == null
        || output.formattedText().isBlank()
        || output.formattedText().length() > 20000)
      throw new InvalidModelOutputException("All expected product fields must be present.");
    for (ExtractedValue field :
        List.of(
            output.productName(),
            output.ingredients(),
            output.manufacturer(),
            output.manufacturerAddress(),
            output.countryOfOrigin())) validate(field);
    if (output.ingredients().value().length() > 10000)
      throw new InvalidModelOutputException("The structured ingredients exceed 10,000 characters.");
    if (output.uncertainFragments().size() > 30)
      throw new InvalidModelOutputException("Too many uncertain OCR fragments were returned.");
  }

  private void validate(ExtractedValue field) {
    if (field.value() == null || field.evidence() == null || !validConfidence(field.confidence()))
      throw new InvalidModelOutputException("An extracted field has an invalid shape.");
    if (field.value().isBlank()) {
      if (!field.evidence().isBlank() || field.confidence() != 0)
        throw new InvalidModelOutputException(
            "Unavailable fields must have empty evidence and zero confidence.");
    }
  }

  private void validate(HalalDecision decision) {
    Set<String> verdicts = Set.of("Halal", "Haram", "Mashbooh", "Unknown");
    if (decision == null
        || !verdicts.contains(decision.verdict())
        || decision.reasoning() == null
        || decision.reasoning().isBlank()
        || decision.reasoning().length() > 4000
        || decision.flaggedIngredients() == null
        || !validConfidence(decision.confidence())
        || decision.limitations() == null
        || decision.limitations().isBlank()
        || decision.formattedIngredients() == null
        || decision.formattedIngredients().isBlank()
        || decision.formattedIngredients().length() > 10000)
      throw new InvalidModelOutputException("The assessment fields are incomplete or invalid.");
    if (decision.flaggedIngredients().size() > 50)
      throw new InvalidModelOutputException("Too many ingredients were flagged.");

    Set<String> classifications = Set.of("PROHIBITED", "AMBIGUOUS");
    Set<String> uniqueEvidence = new HashSet<>();
    for (FlaggedIngredient flag : decision.flaggedIngredients()) {
      if (flag == null
          || flag.ingredient() == null
          || flag.ingredient().isBlank()
          || !classifications.contains(flag.classification())
          || flag.evidence() == null
          || flag.evidence().isBlank()
          || !uniqueEvidence.add(normalize(flag.evidence())))
        throw new InvalidModelOutputException("A flagged ingredient is invalid or ungrounded.");
    }
    boolean prohibited =
        decision.flaggedIngredients().stream()
            .anyMatch(flag -> flag.classification().equals("PROHIBITED"));
    boolean ambiguous =
        decision.flaggedIngredients().stream()
            .anyMatch(flag -> flag.classification().equals("AMBIGUOUS"));
    if (decision.verdict().equals("Haram") && !prohibited)
      throw new InvalidModelOutputException("A Haram verdict requires prohibited evidence.");
    if (decision.verdict().equals("Mashbooh") && (!ambiguous || prohibited))
      throw new InvalidModelOutputException("A Mashbooh verdict requires ambiguous evidence only.");
    if (decision.verdict().equals("Halal") && !decision.flaggedIngredients().isEmpty())
      throw new InvalidModelOutputException("A Halal verdict cannot contain flagged ingredients.");
  }

  private boolean validConfidence(double confidence) {
    return Double.isFinite(confidence) && confidence >= 0 && confidence <= 1;
  }

  private String normalize(String text) {
    return text.toLowerCase(Locale.ROOT).replaceAll("\\s+", " ").trim();
  }

  public record ExtractedValue(String value, String evidence, double confidence) {
    public ExtractedField toApi() {
      return new ExtractedField(value, confidence, evidence);
    }
  }

  public record StructuredPackaging(
      ExtractedValue productName,
      ExtractedValue ingredients,
      ExtractedValue manufacturer,
      ExtractedValue manufacturerAddress,
      ExtractedValue countryOfOrigin,
      List<String> uncertainFragments,
      String formattedText) {}

  public record FlaggedIngredient(String ingredient, String classification, String evidence) {}

  public record HalalDecision(
      String verdict,
      String reasoning,
      List<FlaggedIngredient> flaggedIngredients,
      double confidence,
      String limitations,
      String formattedIngredients) {}

  public static class InvalidModelOutputException extends RuntimeException {
    public InvalidModelOutputException(String message) {
      super(message);
    }
  }

  public static class InsufficientEvidenceException extends RuntimeException {
    public InsufficientEvidenceException(String message) {
      super(message);
    }
  }
}
