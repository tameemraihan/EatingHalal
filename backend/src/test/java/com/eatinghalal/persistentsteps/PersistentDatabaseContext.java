package com.eatinghalal.persistentsteps;

import com.eatinghalal.TestOcrConfiguration;
import io.cucumber.spring.CucumberContextConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@CucumberContextConfiguration
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestOcrConfiguration.class)
public class PersistentDatabaseContext {
  @DynamicPropertySource
  static void database(DynamicPropertyRegistry registry) {
    String url =
        System.getenv()
            .getOrDefault(
                "CUCUMBER_PERSISTENT_DATABASE_URL",
                "jdbc:postgresql://127.0.0.1:5432/eatinghalal");
    registry.add("spring.datasource.url", () -> url);
    registry.add(
        "spring.datasource.username",
        () -> System.getenv().getOrDefault("CUCUMBER_PERSISTENT_DATABASE_USER", "eatinghalal"));
    registry.add(
        "spring.datasource.password",
        () -> System.getenv().getOrDefault("CUCUMBER_PERSISTENT_DATABASE_PASSWORD", ""));
    registry.add("spring.flyway.enabled", () -> true);
    registry.add("eatinghalal.demo", () -> false);
    registry.add("eatinghalal.ocr.enabled", () -> false);
    registry.add("eatinghalal.open-food-facts.enabled", () -> false);
    registry.add("eatinghalal.test.expected-persistent-database", () -> databaseName(url));
  }

  private static String databaseName(String jdbcUrl) {
    int slash = jdbcUrl.lastIndexOf('/');
    if (slash < 0 || slash == jdbcUrl.length() - 1)
      throw new IllegalStateException("CUCUMBER_PERSISTENT_DATABASE_URL has no database name.");
    String name = jdbcUrl.substring(slash + 1);
    int parameters = name.indexOf('?');
    return parameters < 0 ? name : name.substring(0, parameters);
  }
}
