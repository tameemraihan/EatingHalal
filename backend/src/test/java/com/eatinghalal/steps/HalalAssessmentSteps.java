package com.eatinghalal.steps;

import com.eatinghalal.TestEnvironment;
import com.eatinghalal.TestProviderEnvironment;
import io.cucumber.spring.CucumberContextConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.context.annotation.Import;

@CucumberContextConfiguration
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(com.eatinghalal.TestOcrConfiguration.class)
public class HalalAssessmentSteps {
  @DynamicPropertySource
  static void database(DynamicPropertyRegistry registry) {
    String externalUrl = System.getenv().getOrDefault("CUCUMBER_RESET_DATABASE_URL", "").trim();
    if (externalUrl.isEmpty()) {
      registry.add(
          "spring.datasource.url",
          () -> TestEnvironment.DATABASE.getJdbcUrl("postgres", "postgres"));
      registry.add("spring.datasource.username", () -> "postgres");
      registry.add("spring.datasource.password", () -> "");
      registry.add("eatinghalal.test.expected-reset-database", () -> "postgres");
      registry.add("eatinghalal.test.require-test-database-suffix", () -> false);
    } else {
      if (!"true".equalsIgnoreCase(System.getenv("CUCUMBER_ALLOW_RESET")))
        throw new IllegalStateException(
            "External Cucumber database reset requires CUCUMBER_ALLOW_RESET=true.");
      String databaseName = databaseName(externalUrl);
      if (!databaseName.endsWith("_test"))
        throw new IllegalStateException(
            "External Cucumber database reset refused: database name must end in _test.");
      registry.add("spring.datasource.url", () -> externalUrl);
      registry.add(
          "spring.datasource.username",
          () -> System.getenv().getOrDefault("CUCUMBER_RESET_DATABASE_USER", "eatinghalal"));
      registry.add(
          "spring.datasource.password",
          () -> System.getenv().getOrDefault("CUCUMBER_RESET_DATABASE_PASSWORD", ""));
      registry.add("eatinghalal.test.expected-reset-database", () -> databaseName);
      registry.add("eatinghalal.test.require-test-database-suffix", () -> true);
    }
    registry.add("eatinghalal.demo", () -> false);
    registry.add("eatinghalal.ocr.enabled", () -> false);
    registry.add("eatinghalal.open-food-facts.enabled", () -> true);
    registry.add(
        "eatinghalal.open-food-facts.base-url",
        () ->
            "http://127.0.0.1:" + TestProviderEnvironment.PROVIDER.getAddress().getPort());
    registry.add("eatinghalal.open-food-facts.user-agent", () -> "EatingHalalIntegrationTests/1.0");
  }

  private static String databaseName(String jdbcUrl) {
    int slash = jdbcUrl.lastIndexOf('/');
    if (slash < 0 || slash == jdbcUrl.length() - 1)
      throw new IllegalStateException("CUCUMBER_RESET_DATABASE_URL has no database name.");
    String name = jdbcUrl.substring(slash + 1);
    int parameters = name.indexOf('?');
    return parameters < 0 ? name : name.substring(0, parameters);
  }
}
