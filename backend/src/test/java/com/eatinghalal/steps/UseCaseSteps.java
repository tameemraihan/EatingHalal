package com.eatinghalal.steps;

import static org.junit.jupiter.api.Assertions.*;

import com.eatinghalal.TestOcrConfiguration;
import com.eatinghalal.TestProviderEnvironment;
import com.eatinghalal.model.*;
import com.eatinghalal.repository.*;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import java.io.*;
import java.util.*;
import javax.imageio.ImageIO;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Acceptance steps call the running HTTP API and verify records in real PostgreSQL. */
public class UseCaseSteps {
  @LocalServerPort int port;
  @Autowired ProductRepository products;
  @Autowired ProductImageRepository productImages;
  @Autowired AssessmentRepository assessments;
  @Autowired ShoppingListEntryRepository entries;
  @Autowired UserAccountRepository users;
  @Autowired PasswordEncoder passwords;
  @Autowired ObjectMapper json;
  @Autowired com.eatinghalal.integration.OpenFoodFactsClient externalClient;
  @Autowired JdbcTemplate jdbc;
  @Value("${eatinghalal.test.expected-reset-database:postgres}") String expectedDatabase;
  @Value("${eatinghalal.test.require-test-database-suffix:false}")
  boolean requireTestDatabaseSuffix;
  private SessionFilter session;
  private String csrfToken, csrfHeader;
  private Response response;
  private Product selected;
  private UUID selectedEntry;
  private UUID selectedAssessment;
  private UUID repeatedSearchProduct;
  private UUID repeatedSearchAssessment;
  private String assessmentQuery = "";
  private byte[] packagingImage;

  @Before
  public void reset() {
    String database = jdbc.queryForObject("select current_database()", String.class);
    if (!Objects.equals(expectedDatabase, database))
      throw new IllegalStateException(
          "Database reset refused: expected " + expectedDatabase + " but connected to " + database);
    if (requireTestDatabaseSuffix && (database == null || !database.endsWith("_test")))
      throw new IllegalStateException(
          "Database reset refused: external reset databases must end in _test.");
    entries.deleteAll();
    assessments.deleteAll();
    productImages.deleteAll();
    products.deleteAll();
    users.deleteAll();
    for (String name : new String[] {"demo", "other", "admin"})
      users.save(
          new UserAccount(
              name, passwords.encode("test-password"), name.equals("admin") ? "ADMIN" : "USER"));
    TestProviderEnvironment.PROVIDER_RESPONSE.set("{\"products\":[]}");
    TestOcrConfiguration.resetOcrLines();
    org.springframework.test.util.ReflectionTestUtils.setField(
        externalClient, "lastSearch", java.time.Instant.EPOCH);
    ((Map<?, ?>)
            org.springframework.test.util.ReflectionTestUtils.getField(externalClient, "cache"))
        .clear();
    session = new SessionFilter();
    token();
  }

  private RequestSpecification request() {
    return RestAssured.given().baseUri("http://127.0.0.1").port(port).filter(session);
  }

  private RequestSpecification mutation() {
    return request().header(csrfHeader, csrfToken);
  }

  private void token() {
    Response sessionResponse = request().get("/api/session");
    assertEquals(200, sessionResponse.statusCode());
    csrfHeader = sessionResponse.path("csrfHeader");
    csrfToken = sessionResponse.path("csrfToken");
  }

  private void login(String name) {
    token();
    assertEquals(
        204,
        mutation()
            .formParam("username", name)
            .formParam("password", "test-password")
            .post("/api/login")
            .statusCode());
    token();
  }

  private Product product(String name) {
    return products.findTop30ByNameContainingIgnoreCaseOrderByNameAsc(name).stream()
        .filter(product -> product.name.equals(name))
        .findFirst()
        .orElseGet(
            () ->
                products.save(
                    new Product(
                        name,
                        "Synthetic test fixture",
                        "100 g",
                        "Synthetic ingredients",
                        "Demo only",
                        "Synthetic test",
                        "",
                        null)));
  }

  private void assessed(Product product, String verdict) {
    if (assessments.findFirstByProductIdOrderByVersionDesc(product.id).isEmpty())
      assessments.save(
          new HalalAssessment(
              product,
              1,
              verdict,
              "Synthetic test justification",
              "Synthetic evidence",
              "synthetic-test"));
  }

  private void seedEntry(String name) {
    selected = product(name);
    assessed(selected, "Halal");
    UserAccount owner = users.findByUsername("demo").orElseThrow();
    selectedEntry = entries.save(new ShoppingListEntry(owner, selected, 1)).id;
  }

  private Response list() {
    return request().get("/api/me/shopping-list/entries");
  }

  @Given("the EatingHalal application is available")
  public void available() {
    assertEquals(200, request().get("/api/session").statusCode());
  }

  @Given("the hosted database contains a product named {string}")
  public void hosted(String name) {
    product(name);
  }

  @Given("an available external product source contains a product named {string}")
  public void external(String name) throws Exception {
    TestProviderEnvironment.PROVIDER_RESPONSE.set(
        json.writeValueAsString(
            Map.of(
                "products",
                List.of(
                    Map.of(
                        "code",
                        "999000111",
                        "product_name",
                        name,
                        "brands",
                        "Synthetic provider",
                        "quantity",
                        "250 g",
                        "ingredients_text",
                        "Fixture ingredients",
                        "labels",
                        "",
                        "image_front_url",
                        "https://images.openfoodfacts.org/fixture.jpg")))));
  }

  @Given("an available external product source contains products named {string} and {string}")
  public void externalProducts(String first, String second) throws Exception {
    TestProviderEnvironment.PROVIDER_RESPONSE.set(
        json.writeValueAsString(
            Map.of(
                "products",
                List.of(
                    Map.of(
                        "code",
                        "999000111",
                        "product_name",
                        first,
                        "brands",
                        "Synthetic provider",
                        "quantity",
                        "250 g",
                        "ingredients_text",
                        "Fixture ingredients",
                        "labels",
                        "",
                        "image_front_url",
                        "https://images.openfoodfacts.org/first.jpg"),
                    Map.of(
                        "code",
                        "999000222",
                        "product_name",
                        second,
                        "brands",
                        "Synthetic provider",
                        "quantity",
                        "500 ml",
                        "ingredients_text",
                        "Fixture ingredients",
                        "labels",
                        "",
                        "image_front_url",
                        "https://images.openfoodfacts.org/second.jpg")))));
  }

  @Given("no available product source contains a product matching {string}")
  public void missing(String name) {
    assertTrue(products.findTop30ByNameContainingIgnoreCaseOrderByNameAsc(name).isEmpty());
    TestProviderEnvironment.PROVIDER_RESPONSE.set("{\"products\":[]}");
  }

  @When("the user searches for {string}")
  public void search(String name) {
    response = request().queryParam("query", name).get("/api/products");
    assertEquals(200, response.statusCode());
  }

  @Then("the system displays the matching products")
  public void matchingProducts() {
    assertFalse(response.jsonPath().getList("products").isEmpty());
  }

  @Then("the results include both stored and external matches")
  public void storedAndExternalMatches() {
    assertEquals(2, response.jsonPath().getList("products").size());
    assertTrue(response.<List<String>>path("products.source").contains("Open Food Facts"));
  }

  @Then("each result includes its product name")
  public void names() {
    List<String> names = response.jsonPath().getList("products.name");
    assertFalse(names.isEmpty());
    assertTrue(names.stream().allMatch(n -> n != null && !n.isBlank()));
  }

  @Then("each result includes available manufacturer or package information")
  public void details() {
    assertFalse(response.jsonPath().getList("products.brand").isEmpty());
    assertFalse(response.jsonPath().getList("products.packageDescription").isEmpty());
  }

  @Then("the system informs the user that no matching product was found")
  public void noProducts() {
    assertTrue(response.jsonPath().getList("products").isEmpty());
  }

  @Then("the system offers the user the option to upload a product packaging photo")
  public void offersPhoto() {
    assertEquals(true, response.path("photoUploadOffered"));
  }

  @Then("the imported product is persisted with its source")
  public void imported() {
    Product product = products.findByBarcode("999000111").orElseThrow();
    assertEquals("Open Food Facts", product.source);
    assertFalse(product.sourceUrl.isBlank());
    assertEquals("EatingHalalIntegrationTests/1.0", TestProviderEnvironment.LAST_USER_AGENT.get());
  }

  @Then("the imported product retains its display image link")
  public void importedImage() {
    assertEquals(
        "https://images.openfoodfacts.org/fixture.jpg",
        products.findByBarcode("999000111").orElseThrow().imageUrl);
  }

  @When("the user repeats the search for {string}")
  public void repeatSearch(String name) {
    search(name);
  }

  @When("the user requests the halal status for the external result {string}")
  public void assessExternalResult(String name) {
    repeatedSearchProduct = resultProductId(name);
    Response assessment = request().get("/api/products/" + repeatedSearchProduct + "/assessment");
    assertEquals(200, assessment.statusCode());
    assertEquals(true, assessment.path("persisted"));
    repeatedSearchAssessment = UUID.fromString(assessment.path("id"));
  }

  @Then("both external products remain visible")
  public void externalProductsRemainVisible() {
    List<String> names = response.jsonPath().getList("products.name");
    assertTrue(names.contains("Milk Drink"));
    assertTrue(names.contains("Dairy Choice"));
  }

  @Then("the external result {string} retains its stored assessment")
  public void externalResultRetainsAssessment(String name) {
    assertEquals(repeatedSearchProduct, resultProductId(name));
    Response assessment = request().get("/api/products/" + repeatedSearchProduct + "/assessment");
    assertEquals(200, assessment.statusCode());
    assertEquals(repeatedSearchAssessment, UUID.fromString(assessment.path("id")));
    assertEquals(1, assessments.count());
  }

  private UUID resultProductId(String name) {
    return response.<List<Map<String, Object>>>path("products").stream()
        .filter(product -> name.equals(product.get("name")))
        .map(product -> UUID.fromString((String) product.get("id")))
        .findFirst()
        .orElseThrow();
  }

  @Given("the user has selected {string}")
  public void selected(String name) {
    selected = product(name);
  }

  @Given("a stored halal assessment exists for {string}")
  public void stored(String name) {
    assessed(product(name), "Halal");
  }

  @Given("no stored halal assessment exists for {string}")
  public void noStored(String name) {
    assertTrue(assessments.findFirstByProductIdOrderByVersionDesc(product(name).id).isEmpty());
  }

  @Given("sufficient reliable product information cannot be retrieved")
  public void insufficient() {
    assertTrue(selected.ingredients.startsWith("Synthetic"));
  }

  @When("the user requests the halal status")
  public void status() {
    response = request().get("/api/products/" + selected.id + "/assessment");
  }

  @Then("the system displays the product details")
  public void productDetails() {
    assertEquals(200, response.statusCode());
    assertEquals(selected.name, response.path("product.name"));
  }

  @Then("the system displays the halal status")
  public void verdict() {
    assertEquals(200, response.statusCode());
    assertNotNull(response.path("verdict"));
  }

  @Then("the system displays a plain-language justification for the status")
  public void justification() {
    assertFalse(response.<String>path("justification").isBlank());
  }

  @Then(
      "the system informs the user that a confirmed halal assessment cannot currently be"
          + " produced")
  public void unavailable() {
    assertEquals(422, response.statusCode());
    assertTrue(response.<String>path("message").contains("cannot currently be produced"));
  }

  @Then("the system does not display an unsupported assessment as a confirmed result")
  public void notConfirmed() {
    assertNull(response.path("verdict"));
    assertTrue(assessments.findFirstByProductIdOrderByVersionDesc(selected.id).isEmpty());
  }

  @Given("the assessment-results database is available")
  public void assessmentDatabase() {
    assertTrue(assessments.count() >= 0);
  }

  @Given("an authorised admin opens the stored assessments")
  public void admin() {
    login("admin");
  }

  @Given("stored halal assessments are available")
  public void storedAvailable() {
    selected = product("Haribo Goldbears");
    assessed(selected, "Halal");
    selectedAssessment =
        assessments.findFirstByProductIdOrderByVersionDesc(selected.id).orElseThrow().id;
  }

  @Given("no stored assessment matches {string}")
  public void noAssessment(String query) {
    assertTrue(
        assessments
            .findTop30ByProductNameContainingIgnoreCaseOrderByAssessedAtDesc(query)
            .isEmpty());
  }

  @When("the admin searches for assessments matching {string}")
  public void adminSearch(String query) {
    assessmentQuery = query;
    response = request().queryParam("query", query).get("/api/admin/assessments");
  }

  @When("the admin selects a matching stored assessment")
  public void adminSelect() {
    assertEquals(200, response.statusCode());
    selectedAssessment = UUID.fromString(response.jsonPath().getString("[0].id"));
    response = request().get("/api/admin/assessments/" + selectedAssessment);
  }

  @When("the admin deletes a matching stored assessment")
  public void adminDeletesAssessment() {
    assertEquals(200, response.statusCode());
    selectedAssessment = UUID.fromString(response.jsonPath().getString("[0].id"));
    selected =
        products
            .findById(UUID.fromString(response.jsonPath().getString("[0].product.id")))
            .orElseThrow();
    response = mutation().delete("/api/admin/assessments/" + selectedAssessment);
  }

  @Then("the system removes the selected stored assessment")
  public void selectedAssessmentRemoved() {
    assertEquals(204, response.statusCode());
    assertFalse(assessments.existsById(selectedAssessment));
  }

  @Then("the assessed product remains stored")
  public void assessedProductRemains() {
    assertTrue(products.existsById(selected.id));
  }

  @Then("the system displays the selected product details")
  public void selectedDetails() {
    assertEquals(200, response.statusCode());
    assertNotNull(response.path("product.name"));
  }

  @Then("the system displays the selected halal status")
  public void selectedStatus() {
    verdict();
  }

  @Then("the system displays the selected assessment justification")
  public void selectedJustification() {
    justification();
  }

  @Then("the system displays a no-results message")
  public void noResults() {
    assertEquals(200, response.statusCode());
    assertTrue(response.jsonPath().getList("$").isEmpty());
  }

  @Given("an authorised admin has received a no-results message for {string}")
  public void previousNoResults(String query) {
    login("admin");
    adminSearch(query);
    noResults();
  }

  @Given("a stored assessment matches {string}")
  public void matchingAssessment(String name) {
    assessed(product(name), "Halal");
  }

  @When("the admin refines the search to {string}")
  public void refine(String query) {
    adminSearch(query);
  }

  @Then("the system displays the matching assessments")
  public void matchingAssessments() {
    assertEquals(200, response.statusCode());
    assertFalse(response.jsonPath().getList("$").isEmpty());
  }

  @Given("an unauthorised user attempts to open the stored assessments")
  public void ordinaryUser() {
    login("demo");
  }

  @When("the user requests the stored assessments")
  public void adminRequest() {
    response = request().get("/api/admin/assessments");
  }

  @When("the user attempts to delete the stored assessment")
  public void ordinaryUserDeletesAssessment() {
    response = mutation().delete("/api/admin/assessments/" + selectedAssessment);
  }

  @Then("the system denies access to the stored assessments")
  public void denies() {
    assertEquals(403, response.statusCode());
    assertFalse(response.asString().contains("justification"));
  }

  @Then("the selected stored assessment remains unchanged")
  public void selectedAssessmentRemains() {
    assertTrue(assessments.existsById(selectedAssessment));
  }

  @Given("the shopping list database is available")
  public void listDatabase() {
    login("demo");
    assertEquals(200, list().statusCode());
  }

  @Given("the user's shopping list contains {string} with status {string}")
  public void contains(String name, String verdict) {
    selected = product(name);
    assessed(selected, verdict);
    seedEntry(name);
  }

  @Given("the user's shopping list is empty")
  public void empty() {
    assertTrue(entries.findByOwnerUsernameOrderByAddedAtAsc("demo").isEmpty());
  }

  @Given("the halal assessment result for {string} is displayed")
  public void displayed(String name) {
    selected = product(name);
    assessed(selected, "Halal");
    response = request().get("/api/products/" + selected.id + "/assessment");
    assertEquals(200, response.statusCode());
  }

  @Given("{string} is not on the user's shopping list")
  public void notListed(String name) {
    assertFalse(entries.existsByOwnerUsernameAndProductId("demo", product(name).id));
  }

  @Given("{string} is already on the user's shopping list")
  public void alreadyListed(String name) {
    seedEntry(name);
  }

  @When("the user opens the shopping list")
  public void opensList() {
    response = list();
  }

  @When("the user adds {string} to the shopping list")
  public void adds(String name) {
    response =
        mutation()
            .contentType("application/json")
            .body(Map.of("productId", product(name).id, "quantity", 1))
            .post("/api/me/shopping-list/entries");
  }

  @Then("the system displays the shopping list")
  public void displaysList() {
    assertEquals(200, response.statusCode());
  }

  @Then("the shopping list includes {string}")
  public void includes(String name) {
    assertTrue(response.jsonPath().getList("product.name").contains(name));
  }

  @Then("each entry includes the product name and halal status")
  public void entryDetails() {
    assertNotNull(response.jsonPath().getString("[0].product.name"));
    assertNotNull(response.jsonPath().getString("[0].verdict"));
  }

  @Then("the system informs the user that the shopping list is empty")
  public void listEmpty() {
    Response current = list();
    assertEquals(200, current.statusCode());
    assertTrue(current.jsonPath().getList("$").isEmpty());
  }

  @Then("the system saves {string} to the user's shopping list")
  public void saved(String name) {
    assertTrue(entries.existsByOwnerUsernameAndProductId("demo", product(name).id));
  }

  @Then("the system confirms that {string} has been added")
  public void added(String name) {
    assertEquals(201, response.statusCode());
    assertEquals(name, response.path("product.name"));
  }

  @Then("the system informs the user that {string} is already on the shopping list")
  public void duplicate(String name) {
    assertEquals(409, response.statusCode());
  }

  @Then("the system does not add a duplicate entry")
  public void noDuplicate() {
    assertEquals(1, entries.findByOwnerUsernameOrderByAddedAtAsc("demo").size());
  }

  @When("the user removes {string} from the shopping list")
  public void removes(String name) {
    response = mutation().delete("/api/me/shopping-list/entries/" + selectedEntry);
  }

  @Then("the system removes {string} from the user's shopping list")
  public void removed(String name) {
    assertFalse(entries.existsByOwnerUsernameAndProductId("demo", product(name).id));
    assertTrue(products.existsById(product(name).id));
  }

  @Then("the system confirms that {string} has been removed")
  public void removedConfirmation(String name) {
    assertEquals(204, response.statusCode());
  }

  @Then("the system displays the updated shopping list")
  public void updatedList() {
    assertEquals(200, list().statusCode());
  }

  @When("the user clears the shopping list")
  public void clears() {
    response = mutation().delete("/api/me/shopping-list/entries");
  }

  @Then("the system removes all products from the user's shopping list")
  public void cleared() {
    assertTrue(entries.findByOwnerUsernameOrderByAddedAtAsc("demo").isEmpty());
  }

  @Then("the system confirms that the shopping list has been cleared")
  public void clearedConfirmation() {
    assertEquals(204, response.statusCode());
  }

  @When("the user changes the saved quantity to {int}")
  public void quantity(int quantity) {
    response =
        mutation()
            .contentType("application/json")
            .body(Map.of("quantity", quantity))
            .patch("/api/me/shopping-list/entries/" + selectedEntry);
  }

  @Then("the persisted quantity is {int}")
  public void persistedQuantity(int quantity) {
    assertEquals(200, response.statusCode());
    assertEquals(quantity, entries.findById(selectedEntry).orElseThrow().quantity);
  }

  @Then("the quantity change is rejected")
  public void rejectedQuantity() {
    assertEquals(400, response.statusCode());
    assertEquals(1, entries.findById(selectedEntry).orElseThrow().quantity);
  }

  @When("another signed-in user requests the first user's shopping-list entry")
  public void crossUser() {
    login("other");
    quantity(5);
  }

  @Then("the entry is inaccessible and remains unchanged")
  public void ownership() {
    assertEquals(404, response.statusCode());
    assertEquals(1, entries.findById(selectedEntry).orElseThrow().quantity);
    assertTrue(list().jsonPath().getList("$").isEmpty());
  }

  @Given("the selected product has only a Haram assessment")
  public void haram() {
    selected = product("Synthetic Haram Fixture");
    assessed(selected, "Haram");
  }

  @When("the user tries to save the selected product")
  public void saveSelected() {
    adds(selected.name);
  }

  @Then("the ineligible product is not saved")
  public void ineligible() {
    assertEquals(422, response.statusCode());
    assertEquals(0, entries.count());
  }

  @When("the user submits a quantity change without a CSRF token")
  public void withoutCsrf() {
    response =
        request()
            .contentType("application/json")
            .body(Map.of("quantity", 4))
            .patch("/api/me/shopping-list/entries/" + selectedEntry);
  }

  @Then("the CSRF check rejects the change")
  public void csrfRejected() {
    assertEquals(403, response.statusCode());
    assertEquals(1, entries.findById(selectedEntry).orElseThrow().quantity);
  }

  @When("the user chooses to upload a product packaging photo")
  public void choosesPhotoUpload() {
    response = request().get("/api/photos");
  }

  @Then("the product packaging photo upload flow is started")
  public void photoUploadStarted() {
    assertEquals(200, response.statusCode());
    assertEquals(false, response.path("cameraRequired"));
    assertTrue(response.<List<String>>path("acceptedTypes").contains("image/webp"));
  }

  @Given("reliable product information and the halal assessment pipeline are available")
  public void reliableInformation() {
    selected.ingredients = "Water, oats, sunflower oil, sea salt";
    selected.brand = "Example Foods GmbH";
    products.save(selected);
  }

  @Then("the system normalises the product data into the canonical format")
  public void canonicalAssessmentInput() {
    HalalAssessment assessment =
        assessments.findFirstByProductIdOrderByVersionDesc(selected.id).orElseThrow();
    assertTrue(assessment.inputSnapshot.contains("ingredients"));
    assertTrue(assessment.inputSnapshot.contains("Example Foods GmbH"));
  }

  @Then("the system creates and stores a halal assessment for {string}")
  public void generatedAssessment(String name) {
    assertEquals(200, response.statusCode());
    HalalAssessment assessment =
        assessments.findFirstByProductIdOrderByVersionDesc(product(name).id).orElseThrow();
    assertEquals(
        com.eatinghalal.service.LanguageModelPipeline.ASSESSMENT_VERSION, assessment.evaluatorVersion);
  }

  @Then("the system displays the product details, halal status, and justification")
  public void generatedAssessmentDisplayed() {
    productDetails();
    verdict();
    justification();
  }

  @Given("the OCR engine is available")
  public void ocrAvailable() {
    assertNotNull(TestOcrConfiguration.OCR_LINES.get());
  }

  @Given("the user has a valid product packaging image with readable information")
  public void validPackagingImage() throws IOException {
    packagingImage = imageBytes();
  }

  @Given("the user has selected an unsupported or corrupted image file")
  public void corruptedPackagingImage() {
    packagingImage = new byte[] {1, 2, 3, 4};
  }

  @Given("the user has selected a valid but unreadable product packaging image")
  public void unreadablePackagingImage() throws IOException {
    packagingImage = imageBytes();
    TestOcrConfiguration.OCR_LINES.set(List.of());
  }

  @Given("the user has uploaded a readable product packaging image with ingredients only")
  public void incompletePackagingImage() throws IOException {
    packagingImage = imageBytes();
    TestOcrConfiguration.OCR_LINES.set(
        List.of(
            new com.eatinghalal.integration.OcrClient.TextLine(
                "Ingredients: flour, water, salt", 0.93)));
    uploadPackagingImage();
  }

  @When("the user uploads the product packaging image")
  public void uploadPackagingImage() {
    response =
        mutation()
            .multiPart("photo", "packaging.png", packagingImage, "image/png")
            .post("/api/photos");
  }

  @When("the user uploads a valid replacement product packaging image")
  public void uploadReplacementImage() throws IOException {
    validPackagingImage();
    uploadPackagingImage();
  }

  @When("the system structures the extracted product information")
  public void structuresProductInformation() {
    assertNotNull(response);
  }

  @Then("the system validates the image file")
  public void validatesImage() {
    assertEquals(200, response.statusCode());
  }

  @Then("the system validates the replacement image file")
  public void validatesReplacementImage() {
    validatesImage();
  }

  @Then("the system extracts text and confidence scores from the image")
  public void extractsText() {
    assertFalse(response.<String>path("rawText").isBlank());
    assertTrue(response.<Float>path("ingredients.confidence") > 0);
  }

  @Then("the system structures the available product information")
  public void structuresInformation() {
    String ingredients = response.path("ingredients.value");
    assertTrue(ingredients.contains("oats"));
    assertFalse(ingredients.contains("Manufacturer"));
    assertEquals("Example Foods GmbH", response.path("manufacturer.value"));
    assertEquals("Example Street 1, Berlin", response.path("manufacturerAddress.value"));
    assertEquals("Germany", response.path("countryOfOrigin.value"));
  }

  @Then("the system prepares canonical product data for the halal assessment pipeline")
  public void preparesCanonicalProductData() {
    assertTrue(response.<List<String>>path("missingFields").isEmpty());
    assertEquals(true, response.path("requiresConfirmation"));
  }

  @Then("the system returns an invalid-image error")
  public void invalidImageError() {
    assertEquals(400, response.statusCode());
    assertTrue(response.<String>path("message").contains("valid JPEG"));
  }

  @Then("the system informs the user that the photo cannot be read reliably")
  public void unreadableImageError() {
    assertEquals(422, response.statusCode());
    assertTrue(response.<String>path("message").contains("cannot be read reliably"));
  }

  @Then("the system asks the user to upload another product photo")
  public void asksForAnotherPhoto() {
    unreadableImageError();
  }

  @Then("the system treats the ingredients as sufficient required information")
  public void identifiesMissingInformation() {
    assertEquals(200, response.statusCode());
    assertTrue(response.<List<String>>path("missingFields").isEmpty());
    assertEquals("", response.path("productName.value"));
    assertEquals("", response.path("manufacturer.value"));
  }

  @Then("the system permits assessment without other product details")
  public void asksForCompletePhoto() {
    long productsBefore = products.count();
    long assessmentsBefore = assessments.count();
    response =
        mutation()
            .contentType(ContentType.JSON)
            .body(
                Map.of(
                    "productName", "",
                    "manufacturer", "",
                    "manufacturerAddress", "",
                    "countryOfOrigin", "",
                    "ingredients", "flour, water, salt"))
            .post("/api/photos/assess");
    assertEquals(200, response.statusCode());
    assertEquals("Unidentified packaged product", response.path("product.name"));
    assertEquals("Halal", response.path("verdict"));
    assertEquals(false, response.path("persisted"));
    assertEquals("flour, water, salt", response.path("formattedIngredients"));
    assertNull(response.path("id"));
    assertEquals(productsBefore, products.count());
    assertEquals(assessmentsBefore, assessments.count());
    assertEquals(0, productImages.count());
  }

  @Given("the user is signed in to save a product")
  public void signedInToSaveProduct() {
    login("demo");
  }

  @When("the user explicitly saves a complete image product submission")
  public void savesCompleteImageProduct() throws IOException {
    byte[] frontImage = imageBytes();
    byte[] packagingView = imageBytes();
    response =
        mutation()
            .multiPart("productName", "Saved Oat Biscuits")
            .multiPart("description", "A packet of oat biscuits")
            .multiPart("manufacturer", "Example Foods GmbH")
            .multiPart("ingredients", "oats, sugar, sunflower oil")
            .multiPart("manufacturerAddress", "Example Street 1, Berlin")
            .multiPart("countryOfOrigin", "Germany")
            .multiPart("frontView", "front.png", frontImage, "image/png")
            .multiPart("packagingView", "packaging.png", packagingView, "image/png")
            .post("/api/photos/save");
  }

  @Then("the system persists the product, assessment and required product images")
  public void persistsCompleteImageProduct() {
    assertEquals(200, response.statusCode());
    assertEquals(true, response.path("persisted"));
    assertEquals("oats, sugar, sunflower oil", response.path("formattedIngredients"));
    UUID productId = UUID.fromString(response.path("product.id"));
    String imageUrl = response.path("product.imageUrl");
    assertEquals("/api/products/" + productId + "/images/front", imageUrl);
    assertEquals(1, products.count());
    assertEquals(1, assessments.count());
    assertEquals(2, productImages.countByProductId(productId));
    Response imageResponse = request().get(imageUrl);
    assertEquals(200, imageResponse.statusCode());
    assertEquals("image/png", imageResponse.contentType());
    assertTrue(imageResponse.asByteArray().length > 0);
  }

  @Then("the saved images are available as a gallery and full-size views")
  public void savedImagesAreAvailableForDisplay() {
    UUID productId = UUID.fromString(response.path("product.id"));
    Response galleryResponse = request().get("/api/products/" + productId + "/images");
    assertEquals(200, galleryResponse.statusCode());
    assertEquals(List.of("FRONT", "PACKAGING"), galleryResponse.path("role"));
    assertEquals(
        List.of(
            "/api/products/" + productId + "/images/front",
            "/api/products/" + productId + "/images/packaging"),
        galleryResponse.path("url"));
    assertEquals(200, request().get("/api/products/" + productId + "/images/packaging").statusCode());
  }

  @When("the user attempts to save an incomplete image product submission")
  public void savesIncompleteImageProduct() throws IOException {
    response =
        mutation()
            .multiPart("productName", "Incomplete Oat Biscuits")
            .multiPart("description", "")
            .multiPart("ingredients", "oats, sugar")
            .multiPart("packagingView", "packaging.png", imageBytes(), "image/png")
            .post("/api/photos/save");
  }

  @Then("the system rejects the save and stores no image-derived product data")
  public void rejectsIncompleteImageProduct() {
    assertEquals(400, response.statusCode());
    assertEquals(0, products.count());
    assertEquals(0, assessments.count());
    assertEquals(0, productImages.count());
  }

  private byte[] imageBytes() throws IOException {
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

  @Then("the search results include the product {string}")
  public void searchResultsIncludeProduct(String name) {
    assertEquals(200, response.statusCode());
    List<String> names = response.jsonPath().getList("products.name");
    assertTrue(names.contains(name));
  }

  @Given("the user has selected a valid image in an unsupported format")
  public void unsupportedFormatPackagingImage() throws IOException {
    packagingImage = gifImageBytes();
  }

  @When("the user uploads the unsupported packaging image")
  public void uploadUnsupportedPackagingImage() {
    response =
        mutation()
            .multiPart("photo", "packaging.gif", packagingImage, "image/gif")
            .post("/api/photos");
  }

  @Then("the system rejects the unsupported image format")
  public void unsupportedImageFormatError() {
    assertEquals(400, response.statusCode());
    assertTrue(response.<String>path("message").contains("JPEG, PNG or WebP"));
  }

  @When("the user requests the stored assessment by its ID")
  public void ordinaryUserRequestsAssessmentById() {
    response = request().get("/api/admin/assessments/" + selectedAssessment);
  }

  @Then("the system denies access to the stored assessment detail")
  public void deniesAssessmentDetail() {
    assertEquals(403, response.statusCode());
    assertFalse(response.asString().contains("justification"));
  }

  private byte[] gifImageBytes() throws IOException {
    BufferedImage image = new BufferedImage(100, 100, BufferedImage.TYPE_INT_RGB);
    ByteArrayOutputStream output = new ByteArrayOutputStream();
    ImageIO.write(image, "gif", output);
    return output.toByteArray();
  }
}
