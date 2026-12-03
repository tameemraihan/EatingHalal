package com.eatinghalal.persistentsteps;

import static org.junit.jupiter.api.Assertions.*;

import com.eatinghalal.TestOcrConfiguration;
import io.cucumber.java.After;
import io.cucumber.java.Before;
import io.cucumber.java.en.*;
import io.restassured.RestAssured;
import io.restassured.filter.session.SessionFilter;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import io.restassured.specification.RequestSpecification;
import java.awt.Color;
import java.awt.Font;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.util.*;
import javax.imageio.ImageIO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;

public class PersistentDatabaseSteps {
  private static final List<String> APPLICATION_TABLES =
      List.of(
          "user_account",
          "product",
          "halal_assessment",
          "shopping_list_entry",
          "product_image");

  @LocalServerPort int port;
  @Value("${eatinghalal.test.expected-persistent-database}") String expectedDatabase;
  private final JdbcTemplate jdbc;
  private final SessionFilter session = new SessionFilter();
  private Map<String, String> beforeFingerprint;
  private String csrfHeader;
  private String csrfToken;
  private Response response;

  public PersistentDatabaseSteps(JdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  @Before(order = 0)
  public void capturePersistentData() {
    assertEquals(expectedDatabase, jdbc.queryForObject("select current_database()", String.class));
    beforeFingerprint = fingerprint();
    TestOcrConfiguration.resetOcrLines();
    Response sessionResponse = request().get("/api/session");
    assertEquals(200, sessionResponse.statusCode());
    csrfHeader = sessionResponse.path("csrfHeader");
    csrfToken = sessionResponse.path("csrfToken");
  }

  @After(order = 100)
  public void verifyPersistentDataWasNotChanged() {
    assertEquals(beforeFingerprint, fingerprint(), "A persistent application table was modified.");
  }

  @Given("the persistent application schema is available")
  public void persistentSchemaAvailable() {
    for (String table : APPLICATION_TABLES)
      assertEquals(1, jdbc.queryForObject("select count(*) from pg_tables where schemaname = 'public' and tablename = ?", Integer.class, table));
  }

  @When("the user performs a search guaranteed not to import data")
  public void searchWithoutImport() {
    response =
        request()
            .queryParam("query", "cucumber-read-only-" + UUID.randomUUID())
            .get("/api/products");
  }

  @Then("the search returns without changing persistent product data")
  public void searchReturnsWithoutChanges() {
    assertEquals(200, response.statusCode());
    assertTrue(response.jsonPath().getList("products").isEmpty());
    assertEquals(true, response.path("photoUploadOffered"));
    assertPersistentDataUnchanged();
  }

  @When("the user checks the supported photo input options")
  public void photoCapabilities() {
    response = request().get("/api/photos");
  }

  @Then("JPEG PNG and WebP are offered without requiring a camera")
  public void supportedPhotoOptions() {
    assertEquals(200, response.statusCode());
    assertEquals(false, response.path("cameraRequired"));
    assertEquals(
        List.of("image/jpeg", "image/png", "image/webp"),
        response.<List<String>>path("acceptedTypes"));
  }

  @When("the user requests a temporary image-derived assessment")
  public void temporaryAssessment() throws Exception {
    byte[] image = imageBytes();
    Response extraction =
        mutation()
            .multiPart("photo", "packaging.png", image, "image/png")
            .post("/api/photos");
    assertEquals(200, extraction.statusCode());
    response =
        mutation()
            .contentType(ContentType.JSON)
            .body(
                Map.of(
                    "productName", extraction.path("productName.value"),
                    "manufacturer", extraction.path("manufacturer.value"),
                    "manufacturerAddress", extraction.path("manufacturerAddress.value"),
                    "countryOfOrigin", extraction.path("countryOfOrigin.value"),
                    "ingredients", extraction.path("ingredients.value")))
            .post("/api/photos/assess");
  }

  @Then("the temporary assessment is returned without persistence")
  public void temporaryAssessmentIsNotPersisted() {
    assertEquals(200, response.statusCode());
    assertEquals(false, response.path("persisted"));
    assertNull(response.path("id"));
    assertPersistentDataUnchanged();
  }

  @When("an anonymous user requests protected persistent resources")
  public void anonymousProtectedRequests() {
    Response admin = request().get("/api/admin/assessments");
    Response shoppingList = request().get("/api/me/shopping-list/entries");
    assertEquals(401, admin.statusCode());
    response = shoppingList;
  }

  @Then("access is denied without changing persistent data")
  public void protectedAccessDenied() {
    assertEquals(401, response.statusCode());
    assertPersistentDataUnchanged();
  }

  private RequestSpecification request() {
    return RestAssured.given().baseUri("http://127.0.0.1").port(port).filter(session);
  }

  private RequestSpecification mutation() {
    return request().header(csrfHeader, csrfToken);
  }

  private void assertPersistentDataUnchanged() {
    assertEquals(beforeFingerprint, fingerprint(), "A persistent application table was modified.");
  }

  private Map<String, String> fingerprint() {
    Map<String, String> result = new LinkedHashMap<>();
    for (String table : APPLICATION_TABLES) {
      String sql =
          "select md5(coalesce(string_agg(row_hash, '|' order by row_hash), '')) from ("
              + "select md5(row_to_json(snapshot_row)::text) row_hash from \""
              + table
              + "\" snapshot_row) row_fingerprints";
      result.put(table, jdbc.queryForObject(sql, String.class));
    }
    return result;
  }

  private byte[] imageBytes() throws Exception {
    BufferedImage image = new BufferedImage(900, 500, BufferedImage.TYPE_INT_RGB);
    Graphics2D graphics = image.createGraphics();
    graphics.setColor(Color.WHITE);
    graphics.fillRect(0, 0, image.getWidth(), image.getHeight());
    graphics.setColor(Color.BLACK);
    graphics.setFont(new Font(Font.SANS_SERIF, Font.PLAIN, 30));
    graphics.drawString("Ingredients and manufacturer details", 40, 100);
    graphics.dispose();
    ByteArrayOutputStream output = new ByteArrayOutputStream();
    ImageIO.write(image, "png", output);
    return output.toByteArray();
  }
}
