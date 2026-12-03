package com.eatinghalal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.eatinghalal.integration.LanguageModelClient.LanguageModelUnavailableException;
import com.eatinghalal.integration.LanguageModelClient.Operation;
import com.eatinghalal.integration.OpenAiLanguageModelClient;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

class OpenAiLanguageModelClientTest {
  private final ObjectMapper json = new ObjectMapper();

  @Test
  void sendsStrictSchemaAndReturnsAssistantJson() throws Exception {
    AtomicReference<String> authorization = new AtomicReference<>();
    AtomicReference<String> requestBody = new AtomicReference<>();
    HttpServer server = HttpServer.create(new InetSocketAddress(0), 0);
    server.createContext(
        "/v1/chat/completions",
        exchange -> {
          authorization.set(exchange.getRequestHeaders().getFirst("Authorization"));
          requestBody.set(
              new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
          byte[] response =
              json.writeValueAsBytes(
                  Map.of(
                      "choices",
                      new Object[] {
                        Map.of(
                            "finish_reason", requestBody.get().contains("truncate-test") ? "length" : "stop",
                            "message",
                            Map.of("content", "{\"ingredients\":\"oats\"}"))
                      }));
          exchange.sendResponseHeaders(200, response.length);
          exchange.getResponseBody().write(response);
          exchange.close();
        });
    server.start();
    try {
      JsonNode schema =
          json.readTree(
              "{\"type\":\"object\",\"additionalProperties\":false,"
                  + "\"required\":[\"ingredients\"],\"properties\":{"
                  + "\"ingredients\":{\"type\":\"string\"}}}");
      OpenAiLanguageModelClient client =
          new OpenAiLanguageModelClient(
              json,
              "http://127.0.0.1:" + server.getAddress().getPort() + "/v1",
              "test-key",
              "gpt-structure-test",
              "gpt-assessment-test",
              5);

      String output =
          client.generate(Operation.STRUCTURE_PACKAGING, "system", "user", schema);

      assertEquals("{\"ingredients\":\"oats\"}", output);
      assertEquals("Bearer test-key", authorization.get());
      JsonNode request = json.readTree(requestBody.get());
      assertEquals("gpt-structure-test", request.path("model").asText());
      assertEquals(8192, request.path("max_completion_tokens").asInt());
      assertEquals("json_schema", request.at("/response_format/type").asText());
      assertEquals(true, request.at("/response_format/json_schema/strict").asBoolean());
      assertEquals(schema, request.at("/response_format/json_schema/schema"));

      client.generate(Operation.ASSESS_HALAL, "system", "user", schema);
      JsonNode assessmentRequest = json.readTree(requestBody.get());
      assertEquals("gpt-assessment-test", assessmentRequest.path("model").asText());
      assertEquals(8192, assessmentRequest.path("max_completion_tokens").asInt());
      assertThrows(LanguageModelUnavailableException.class,
          () -> client.generate(Operation.STRUCTURE_PACKAGING, "system", "truncate-test", schema));
    } finally {
      server.stop(0);
    }
  }

  @Test
  void rejectsRequestsWhenApiKeyIsMissing() throws Exception {
    OpenAiLanguageModelClient client =
        new OpenAiLanguageModelClient(
            json,
            "http://127.0.0.1:1/v1",
            "",
            "gpt-structure-test",
            "gpt-assessment-test",
            1);

    LanguageModelUnavailableException exception =
        assertThrows(
            LanguageModelUnavailableException.class,
            () ->
                client.generate(
                    Operation.ASSESS_HALAL,
                    "system",
                    "user",
                    json.readTree("{\"type\":\"object\"}")));

    assertEquals(
        "OpenAI is not configured. Set OPENAI_API_KEY before starting the backend.",
        exception.getMessage());
  }
}
