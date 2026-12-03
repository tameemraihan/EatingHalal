package com.eatinghalal.integration;

import com.fasterxml.jackson.databind.JsonNode;

public interface LanguageModelClient {
  enum Operation {
    STRUCTURE_PACKAGING,
    ASSESS_HALAL
  }

  String generate(
      Operation operation, String systemPrompt, String userPrompt, JsonNode responseSchema);

  class LanguageModelUnavailableException extends RuntimeException {
    public LanguageModelUnavailableException(String message) {
      super(message);
    }

    public LanguageModelUnavailableException(String message, Throwable cause) {
      super(message, cause);
    }
  }
}
