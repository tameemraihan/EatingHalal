import { test, expect } from "@playwright/test";
test("Search, assessment, personal CRUD and admin review", async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByText("Classroom demonstration", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Use a packaging image", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Password", { exact: true }).fill("demo-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByText("Signed in as")).toBeVisible();
  await page.getByLabel("Product name", { exact: true }).fill("Demo Oat Drink");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("button", { name: "View assessment" }).click();
  await expect(
    page.getByRole("region", { name: "Assessment details" }),
  ).toContainText("Not a real dietary assessment");
  if (await page.getByRole("button", { name: "Clear list" }).isVisible())
    await page.getByRole("button", { name: "Clear list" }).click();
  await page.getByRole("button", { name: "Add to shopping list" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Product added to your shopping list.",
  );
  await page.getByLabel("Quantity for Demo Oat Drink").fill("3");
  await page.getByRole("button", { name: "Save quantity" }).click();
  await expect(page.getByRole("status")).toHaveText("Quantity saved.");
  await page.reload();
  await expect(page.getByLabel("Quantity for Demo Oat Drink")).toHaveValue("3");
  await page.screenshot({
    path: "../docs/submissions/week-08/evidence/images/local-crud-demo.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Username", { exact: true }).fill("other");
  await page.getByLabel("Password", { exact: true }).fill("demo-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByText("Your shopping list is empty.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Username", { exact: true }).fill("demo");
  await page.getByLabel("Password", { exact: true }).fill("demo-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByLabel("Quantity for Demo Oat Drink")).toHaveValue("3");
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(
    page.getByText("Your shopping list is empty.", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("demo-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Find assessments" }).click();
  await expect(
    page.getByRole("heading", { name: "Stored assessment administration" }),
  ).toBeVisible();
  await expect(
    page.getByText("Demo Gelatine Sweets", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await page
    .getByLabel("Product name", { exact: true })
    .fill("Missing classroom snack");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Upload a packaging photo" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Upload a packaging photo" }).click();
  await expect(
    page.getByText("HEIC images are not supported.", { exact: false }),
  ).toBeVisible();
  const packagingPage = await page.context().newPage();
  await packagingPage.setViewportSize({ width: 1400, height: 700 });
  await packagingPage.setContent(
    '<main style="padding:60px;background:white;color:black;font:44px Arial;line-height:1.8">' +
      '<div style="font-weight:bold">Example Oat Biscuits</div>' +
      '<div>Ingredients: oats, sugar, sunflower oil, salt</div>' +
      '<div>Manufacturer: Example Foods GmbH</div>' +
      '<div>Example Street 1, Berlin</div>' +
      '<div>Country of origin: Germany</div>' +
      "</main>",
  );
  const packagingImage = await packagingPage.screenshot();
  await packagingPage.close();
  await page.getByLabel("Packaging image").setInputFiles({
    name: "packaging.png",
    mimeType: "image/png",
    buffer: packagingImage,
  });
  await page.getByRole("button", { name: "Extract product details" }).click();
  await expect(
    page.getByRole("heading", { name: "Review extracted information" }),
  ).toBeVisible();
  await expect(page.getByLabel("Ingredients")).toHaveValue(/oats/i);
  await page.getByRole("button", { name: "Confirm and assess product" }).click();
  await expect(
    page.getByRole("region", { name: "Assessment details" }),
  ).toContainText("Example Oat Biscuits");
  await expect(
    page.getByText("Temporary assessment — not saved", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save this product to the database" })
    .click();
  await page.getByLabel("Product description").fill("Example packet for browser verification");
  await page.getByLabel("Product front view").setInputFiles({
    name: "front.png",
    mimeType: "image/png",
    buffer: packagingImage,
  });
  await page.getByLabel("Username", { exact: true }).fill("demo");
  await page.getByLabel("Password", { exact: true }).fill("demo-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("button", { name: "Save product and images" }).click();
  await expect(
    page.getByText("Stored assessment", { exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/local-photo-assessment.png",
    fullPage: true,
  });
});
test("Mobile layout fits the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Find a product", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: "../docs/submissions/week-08/evidence/images/local-mobile-demo.png",
    fullPage: true,
  });
});

test("Joined OCR spacing remains grounded during structuring", async ({ page }) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Use a packaging image", exact: true })
    .click();
  const labelPage = await page.context().newPage();
  await labelPage.setViewportSize({ width: 1500, height: 500 });
  await labelPage.setContent(
    '<main style="padding:60px;background:white;color:black;font:42px Arial;line-height:1.7">' +
      "INGREDIENTS:Whole fresh potatoes,sliced andcooked in lardwith salt added." +
      "TBHQand BHT added to help protect flavor. This Is A Gluten Free Food." +
      "</main>",
  );
  const labelImage = await labelPage.screenshot();
  await labelPage.close();
  await page.getByLabel("Packaging image").setInputFiles({
    name: "joined-ocr.png",
    mimeType: "image/png",
    buffer: labelImage,
  });
  await page.getByRole("button", { name: "Extract product details" }).click();
  await expect(
    page.getByRole("heading", { name: "Review extracted information" }),
  ).toBeVisible();
  await expect(page.getByLabel("Ingredients")).toHaveValue(/lard/i);
});
