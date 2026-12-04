import { test, expect } from "@playwright/test";
async function signIn(page, username = "demo") {
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password").fill("demo-password");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: username, exact: true }),
  ).toBeVisible();
}
async function signOut(page, username) {
  await page.getByRole("button", { name: username, exact: true }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeVisible();
}
async function packageImage(page, text) {
  const label = await page.context().newPage();
  await label.setViewportSize({ width: 1400, height: 700 });
  await label.setContent(
    '<main style="padding:60px;background:white;color:black;font:44px Arial;line-height:1.8">' +
      text +
      "</main>",
  );
  const buffer = await label.screenshot();
  await label.close();
  return { name: "packaging.png", mimeType: "image/png", buffer };
}

test("Search, assessment, personal CRUD and admin review", async ({ page }) => {
  const runtimeErrors = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  const saveRequests = [];
  page.on("request", (request) => {
    if (
      request.method() === "POST" &&
      request.url().endsWith("/api/photos/save")
    )
      saveRequests.push(request);
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Check a food product" }),
  ).toBeVisible();
  await expect(page.getByLabel("Product name")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Check a label image", exact: true }),
  ).toBeVisible();
  await signIn(page);
  await page.getByRole("tab", { name: "Shopping list" }).click();
  const clear = page.getByRole("button", { name: "Clear list" });
  if (await clear.isVisible()) await clear.click();
  await page.getByRole("tab", { name: "Check a product" }).click();
  await page.getByLabel("Product name").fill("Demo Oat Drink");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("button", { name: /Demo Oat Drink/ }).click();
  await expect(
    page.getByRole("region", { name: "Assessment details" }),
  ).toContainText("Not a real dietary assessment");
  await page.getByRole("button", { name: "Add to shopping list" }).click();
  await expect(page.getByRole("status")).toContainText("Product added");
  await page.getByRole("tab", { name: "Shopping list" }).click();
  await page.getByLabel("Quantity for Demo Oat Drink").fill("3");
  await page.getByRole("button", { name: "Save quantity" }).click();
  await expect(page.getByRole("status")).toContainText("Quantity saved");
  await page.reload();
  await expect(page.getByLabel("Quantity for Demo Oat Drink")).toHaveValue("3");
  await signOut(page, "demo");
  await signIn(page, "other");
  await page.getByRole("tab", { name: "Shopping list" }).click();
  await expect(
    page.getByText("Your shopping list is empty.", { exact: true }),
  ).toBeVisible();
  await signOut(page, "other");
  await signIn(page);
  await page.getByRole("tab", { name: "Shopping list" }).click();
  await expect(page.getByLabel("Quantity for Demo Oat Drink")).toHaveValue("3");
  await page.getByRole("button", { name: "Remove Demo Oat Drink" }).click();
  await expect(
    page.getByText("Your shopping list is empty.", { exact: true }),
  ).toBeVisible();
  await signOut(page, "demo");
  await signIn(page, "admin");
  await page.getByRole("tab", { name: "Admin", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Stored assessments" }),
  ).toBeVisible();
  await expect(
    page.getByText("Demo Gelatine Sweets", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("row")
    .filter({ hasText: "Demo Gelatine Sweets" })
    .getByRole("button", { name: /^Review / })
    .click();
  await expect(
    page.getByRole("region", { name: "Assessment details" }),
  ).toContainText("Demo Gelatine Sweets");
  await signOut(page, "admin");
  await page.getByLabel("Product name").fill("Missing classroom snack");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await expect(page.getByText("We couldn’t find that product")).toBeVisible();
  await page
    .getByRole("button", { name: "Check a label image", exact: true })
    .last()
    .click();
  const upload = await packageImage(
    page,
    "<div>Example Oat Biscuits</div><div>Ingredients: oats, sugar, sunflower oil, salt</div><div>Manufacturer: Example Foods GmbH</div><div>Country of origin: Germany</div>",
  );
  await page
    .getByLabel("Ingredients image", { exact: true })
    .setInputFiles(upload);
  await page.getByRole("button", { name: "Extract ingredients" }).click();
  await expect(
    page.getByRole("heading", { name: "Review the ingredients" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: /Ingredients/ })).toHaveValue(
    /oats/i,
  );
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Assess ingredients" }).click();
  await expect(
    page.getByRole("button", { name: "Save this product" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Assessment details" }),
  ).toContainText("Example Oat Biscuits");
  await page.getByRole("button", { name: "Save this product" }).click();
  expect(saveRequests).toHaveLength(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("button", { name: "Cancel", exact: true }),
  ).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Sign in to save", exact: true }),
  ).toBeInViewport();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page
    .getByLabel("Product description")
    .fill("Example packet for browser verification");
  await page
    .getByLabel("Product front view", { exact: true })
    .setInputFiles(upload);
  await page.getByRole("button", { name: "Sign in to save" }).click();
  await page.getByLabel("Username").fill("demo");
  await page.getByLabel("Password").fill("demo-password");
  await page
    .getByRole("dialog", { name: "Sign in to EatingHalal" })
    .getByRole("button", { name: "Sign in", exact: true })
    .click();
  await page.getByRole("button", { name: "Save product", exact: true }).click();
  await expect(
    page.getByText("Stored assessment", { exact: true }),
  ).toBeVisible();
  expect(saveRequests).toHaveLength(1);
  await expect(
    page.getByRole("img", { name: "Example Oat Biscuits" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Product images" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "View front view full size" })
    .click();
  await expect(
    page.getByRole("dialog", { name: "Front view" }),
  ).toBeVisible();
  await page
    .getByRole("dialog", { name: "Front view" })
    .getByRole("button", { name: "Close" })
    .click();
  await signOut(page, "demo");
  await signIn(page, "admin");
  await page.getByRole("tab", { name: "Admin", exact: true }).click();
  await page.getByLabel("Search assessments").fill("Example Oat Biscuits");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  const savedAssessment = page
    .getByRole("row")
    .filter({ hasText: "Example Oat Biscuits" })
    .first();
  await expect(
    savedAssessment.getByRole("img", { name: "Example Oat Biscuits" }),
  ).toBeVisible();
  await savedAssessment.getByRole("button", { name: /^Review / }).click();
  await expect(
    page.getByRole("heading", { name: "Product images" }),
  ).toBeVisible();
  expect(runtimeErrors).toEqual([]);
});

test("Desktop and mobile entry paths remain visible and fit", async ({
  page,
}) => {
  for (const [width, height] of [
    [1440, 1000],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Check a food product" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Check a label image", exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
  }
});

test("Joined OCR remains reviewable and unsupported files are explained", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Check a label image", exact: true })
    .click();
  await page.getByLabel("Ingredients image", { exact: true }).setInputFiles({
    name: "photo.heic",
    mimeType: "image/heic",
    buffer: Buffer.from("unsupported"),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "HEIC and HEIF" }),
  ).toBeVisible();
  const upload = await packageImage(
    page,
    "INGREDIENTS:Whole fresh potatoes,sliced andcooked in lardwith salt added.TBHQand BHT added to help protect flavor. This Is A Gluten Free Food.",
  );
  await page
    .getByLabel("Ingredients image", { exact: true })
    .setInputFiles(upload);
  await page.getByRole("button", { name: "Extract ingredients" }).click();
  await expect(
    page.getByRole("heading", { name: "Review the ingredients" }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: /Ingredients/ })).toHaveValue(
    /lard/i,
  );
  await expect(page.getByText("Product details (optional)")).toBeVisible();
});

test("Shopping list refreshes current data and recovers from a read failure", async ({
  page,
}) => {
  await page.goto("/");
  await signIn(page);
  const session = await (await page.request.get("/api/session")).json();
  const headers = { [session.csrfHeader]: session.csrfToken };
  await page.request.delete("/api/me/shopping-list/entries", { headers });
  const products = await (
    await page.request.get("/api/products?query=Demo%20Oat%20Drink")
  ).json();
  const added = await page.request.post("/api/me/shopping-list/entries", {
    headers,
    data: { productId: products.products[0].id, quantity: 1 },
  });
  expect(added.ok()).toBeTruthy();
  const entry = await added.json();
  await page.getByRole("tab", { name: "Shopping list" }).click();
  const quantity = page.getByLabel("Quantity for Demo Oat Drink");
  await expect(quantity).toHaveValue("1");
  await page.getByRole("tab", { name: "Check a product" }).click();
  const updated = await page.request.patch(
    "/api/me/shopping-list/entries/" + entry.id,
    { headers, data: { quantity: 7 } },
  );
  expect(updated.ok()).toBeTruthy();
  await page.getByRole("tab", { name: "Shopping list" }).click();
  await expect(quantity).toHaveValue("7");
  await quantity.fill("0");
  await page.getByRole("button", { name: "Save quantity" }).click();
  expect(
    await quantity.evaluate((input) => input.validity.rangeUnderflow),
  ).toBeTruthy();
  const unchanged = await (
    await page.request.get("/api/me/shopping-list/entries")
  ).json();
  expect(unchanged[0].quantity).toBe(7);
  await page.getByRole("tab", { name: "Check a product" }).click();
  await page.route("**/api/me/shopping-list/entries", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({
        message: "Shopping list service is unavailable.",
      }),
    });
  });
  await page.getByRole("tab", { name: "Shopping list" }).click();
  await expect(
    page.getByText("Your shopping list could not be loaded."),
  ).toBeVisible();
  await expect(quantity).toHaveCount(0);
  await expect(
    page.getByText("Your shopping list is empty.", { exact: true }),
  ).toHaveCount(0);
  await page.unroute("**/api/me/shopping-list/entries");
  await page.getByRole("button", { name: "Retry shopping list" }).click();
  await expect(quantity).toHaveValue("7");
  await page.getByRole("button", { name: "Clear list" }).click();
  await expect(
    page.getByText("Your shopping list is empty.", { exact: true }),
  ).toBeVisible();
});

test("Admin deep link loads after sign-in and navigation moves keyboard focus", async ({
  page,
}) => {
  await page.goto("/#admin");
  await signIn(page, "admin");
  await expect(
    page.getByRole("table", { name: "Stored assessments" }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Check a product" }).click();
  await expect(
    page.getByRole("heading", { name: "Check a food product" }),
  ).toBeFocused();
  await page
    .getByRole("button", { name: "Check a label image", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Check a label image" }),
  ).toBeFocused();
  const choose = page.getByRole("button", { name: "Choose ingredients image" });
  await choose.focus();
  const chooser = page.waitForEvent("filechooser");
  await page.keyboard.press("Enter");
  await (
    await chooser
  ).setFiles({
    name: "invalid.heic",
    mimeType: "image/heic",
    buffer: Buffer.from("unsupported"),
  });
  await expect(
    page.getByRole("alert").filter({ hasText: "HEIC and HEIF" }),
  ).toBeVisible();
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.getByRole("tab", { name: "Admin", exact: true }).click();
    await expect(
      page.getByRole(width < 1200 ? "list" : "table", {
        name: "Stored assessments",
      }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBeTruthy();
    await page.getByRole("tab", { name: "Check a product" }).click();
  }
});
