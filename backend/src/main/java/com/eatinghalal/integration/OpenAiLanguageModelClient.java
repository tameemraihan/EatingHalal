package com.eatinghalal.integration;

import com.eatinghalal.integration.LanguageModelClient.LanguageModelUnavailableException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class OpenAiLanguageModelClient implements LanguageModelClient {
  private final ObjectMapper json;
  private final HttpClient http;
  private final URI endpoint;
  private final String apiKey;
  private final String structuringModel;
  private final String assessmentModel;
  private final Duration requestTimeout;

  public OpenAiLanguageModelClient(
      ObjectMapper json,
      @Value("${eatinghalal.llm.base-url:https://api.openai.com/v1}") String baseUrl,
      @Value("${eatinghalal.llm.api-key:}") String apiKey,
      @Value("${eatinghalal.llm.structuring-model:gpt-4.1-mini}") String structuringModel,
      @Value("${eatinghalal.llm.assessment-model:gpt-4.1-mini}") String assessmentModel,
      @Value("${eatinghalal.llm.timeout-seconds:60}") long timeoutSeconds) {
    this.json = json;
    this.http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    this.endpoint = URI.create(baseUrl.replaceAll("/+$", "") + "/chat/completions");
    this.apiKey = apiKey;
    this.structuringModel = structuringModel;
    this.assessmentModel = assessmentModel;
    this.requestTimeout = Duration.ofSeconds(timeoutSeconds);
  }

  @Override
  public String generate(
      Operation operation, String systemPrompt, String userPrompt, JsonNode responseSchema) {
    if (apiKey.isBlank())
      throw new LanguageModelUnavailableException(
          "OpenAI is not configured. Set OPENAI_API_KEY before starting the backend.");
    try {
      String schemaName =
          operation == Operation.STRUCTURE_PACKAGING
              ? "structured_packaging"
              : "halal_assessment";
      String body =
          json.writeValueAsString(
              Map.of(
                  "model", modelFor(operation),
                  "max_completion_tokens", 8192,
                  "messages",
                      List.of(
                          Map.of("role", "system", "content", systemPrompt),
                          Map.of("role", "user", "content", userPrompt)),
                  "response_format",
                      Map.of(
                          "type", "json_schema",
                          "json_schema",
                              Map.of(
                                  "name", schemaName,
                                  "strict", true,
                                  "schema", responseSchema))));
      HttpRequest request =
          HttpRequest.newBuilder(endpoint)
              .timeout(requestTimeout)
              .header("Authorization", "Bearer " + apiKey)
              .header("Content-Type", "application/json")
              .POST(HttpRequest.BodyPublishers.ofString(body))
              .build();
      HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
      if (response.statusCode() < 200 || response.statusCode() >= 300)
        throw providerError(response.statusCode());
      JsonNode root = json.readTree(response.body());
      if (root.path("choices").path(0).path("finish_reason").asText().equals("length"))
        throw new LanguageModelUnavailableException(
            "The model response was incomplete. Try a closer image of the ingredient panel.");
      String refusal = root.path("choices").path(0).path("message").path("refusal").asText("");
      if (!refusal.isBlank())
        throw new LanguageModelUnavailableException(
            "OpenAI declined to process this product data. Try another image.");
      String content =
          root.path("choices").path(0).path("message").path("content").asText("");
      if (content.isBlank())
        throw new LanguageModelUnavailableException("OpenAI returned an empty response.");
      return content;
    } catch (LanguageModelUnavailableException exception) {
      throw exception;
    } catch (InterruptedException exception) {
      Thread.currentThread().interrupt();
      throw new LanguageModelUnavailableException("The OpenAI request was interrupted.", exception);
    } catch (Exception exception) {
      throw new LanguageModelUnavailableException(
          "OpenAI is unavailable for " + operation.name().toLowerCase() + ".", exception);
    }
  }

  private String modelFor(Operation operation) {
    return operation == Operation.STRUCTURE_PACKAGING ? structuringModel : assessmentModel;
  }

  private LanguageModelUnavailableException providerError(int statusCode) {
    return switch (statusCode) {
      case 401, 403 ->
          new LanguageModelUnavailableException(
              "OpenAI authentication failed. Check OPENAI_API_KEY.");
      case 429 ->
          new LanguageModelUnavailableException(
              "OpenAI is rate-limited or the API account has no available quota.");
      default ->
          new LanguageModelUnavailableException(
              "OpenAI returned HTTP " + statusCode + ".");
    };
  }
}
