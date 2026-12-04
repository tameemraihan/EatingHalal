/* global Buffer, HTMLElement, URL, console, document, process */

import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const baseUrl = process.env.CAPTURE_BASE_URL || "http://127.0.0.1:4173";
const outputDirectory = path.resolve("docs/ui/mockups");
const inputImage = "/private/tmp/eatinghalal-documentation-label.png";

const products = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    name: "Oat biscuits",
    brand: "Northfield Foods",
    packageDescription: "Original · 250 g",
    ingredients: "Oats, wheat flour, sugar, sunflower oil, natural flavouring, salt.",
    labels: "Vegetarian",
    source: "Open Food Facts",
    manufacturerAddress: "Example Street 10, Mannheim",
    countryOfOrigin: "Germany",
    sourceUrl: "https://world.openfoodfacts.org",
    retrievedAt: "2026-12-04T08:00:00Z",
    barcode: null,
  },
  {
    id: "22222222-2222-2222-2222-222222222222",
    name: "Simple oat drink",
    brand: "Example Foods",
    packageDescription: "1 litre carton",
    ingredients: "Water, oats (12%), sunflower oil, sea salt.",
    labels: "",
    source: "EatingHalal demo data",
    manufacturerAddress: "",
    countryOfOrigin: "Germany",
    sourceUrl: "",
    retrievedAt: "2026-12-04T08:00:00Z",
    barcode: null,
  },
];

function assessment(product, verdict = "Mashbooh", persisted = true) {
  const halal = verdict === "Halal";
  return {
    id: persisted ? "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa" : null,
    product,
    verdict,
    justification: halal
      ? "The reviewed ingredients contain no identified prohibited or uncertain ingredients."
      : "The label contains natural flavouring whose source is not specified, so clarification is needed.",
    flaggedIngredients: halal
      ? []
      : [
          {
            ingredient: "Natural flavouring",
            classification: "UNCERTAIN",
            evidence: "natural flavouring",
          },
        ],
    confidence: halal ? 0.91 : 0.74,
    limitations: halal
      ? "This screening is based only on the supplied label information."
      : "The flavouring source and production aids are not stated on the package.",
    version: persisted ? 1 : 0,
    evaluatorVersion: "openai-halal-screening-v1",
    assessedAt: "2026-12-04T08:30:00Z",
    persisted,
    formattedIngredients: product.ingredients,
  };
}

const temporaryProduct = {
  ...products[0],
  id: null,
  name: "Cocoa oat bites",
  brand: "Example Foods",
  packageDescription: "",
  ingredients: "Oats, cocoa butter, sugar, soy lecithin, natural flavouring.",
  labels: "",
  source: "Uploaded packaging image (not saved)",
  sourceUrl: "",
  barcode: null,
};

const extraction = {
  productName: { value: "Cocoa oat bites", confidence: 0.88, evidence: "COCOA OAT BITES" },
  ingredients: {
    value: temporaryProduct.ingredients,
    confidence: 0.82,
    evidence: "INGREDIENTS: OATS, COCOA BUTTER, SUGAR, SOY LECITHIN, NATURAL FLAVOURING",
  },
  manufacturer: { value: "Example Foods", confidence: 0.76, evidence: "EXAMPLE FOODS" },
  manufacturerAddress: { value: "", confidence: 0, evidence: "" },
  countryOfOrigin: { value: "Germany", confidence: 0.68, evidence: "MADE IN GERMANY" },
  rawText: "COCOA OAT BITES INGREDIENTS OATS COCOA BUTTER SUGAR SOY LECITHIN NATURAL FLAVOURING",
  formattedText:
    "COCOA OAT BITES\n\nIngredients: Oats, cocoa butter, sugar, soy lecithin, natural flavouring.\n\nMade in Germany.",
  missingFields: [],
  uncertainFragments: ["natural flavouring source"],
  requiresConfirmation: true,
};

function session(kind) {
  return {
    username: kind === "anonymous" ? null : kind === "admin" ? "admin" : "demo",
    admin: kind === "admin",
    demo: true,
    csrfHeaderName: "X-CSRF-TOKEN",
    csrfToken: "documentation-token",
  };
}

async function mockApi(page, sessionKind) {
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const pathname = url.pathname;
    const json = (value, status = 200) =>
      route.fulfill({ status, contentType: "application/json", body: JSON.stringify(value) });

    if (pathname === "/api/session") return json(session(sessionKind));
    if (pathname === "/api/products") {
      const query = url.searchParams.get("query") || "";
      return json({
        products: /missing|unknown/i.test(query) ? [] : products,
        photoUploadOffered: /missing|unknown/i.test(query),
        sourceMessage: /missing|unknown/i.test(query)
          ? "No stored or external product matched this name."
          : "Showing stored products.",
      });
    }
    if (/^\/api\/products\/[^/]+\/assessment$/.test(pathname)) {
      const product = pathname.includes(products[1].id) ? products[1] : products[0];
      return json(assessment(product, product === products[1] ? "Halal" : "Mashbooh"));
    }
    if (pathname === "/api/photos" && request.method() === "POST") return json(extraction);
    if (pathname === "/api/photos/assess")
      return json(assessment(temporaryProduct, "Mashbooh", false));
    if (pathname === "/api/me/shopping-list/entries" && request.method() === "GET")
      return json([
        {
          id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
          product: products[1],
          quantity: 2,
          verdict: "Halal",
          needsReview: false,
          addedAt: "2026-12-04T08:45:00Z",
        },
        {
          id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
          product: products[0],
          quantity: 1,
          verdict: "Mashbooh",
          needsReview: true,
          addedAt: "2026-12-04T08:50:00Z",
        },
      ]);
    if (pathname === "/api/admin/assessments")
      return json([assessment(products[1], "Halal"), assessment(products[0], "Mashbooh")]);
    if (/^\/api\/admin\/assessments\//.test(pathname))
      return json(assessment(products[0], "Mashbooh"));
    return json({ message: "Mock route not configured." }, 404);
  });
}

async function openPage(browser, { mobile = false, sessionKind = "anonymous" } = {}) {
  const viewport = mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 };
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await mockApi(page, sessionKind);
  await page.goto(baseUrl, { waitUntil: "networkidle" });
  return { context, page };
}

async function screenshot(page, name, mobile = false) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  await page.screenshot({
    path: path.join(outputDirectory, name + ".png"),
    fullPage: mobile,
    animations: "disabled",
  });
}

async function productResults(page, query = "oat") {
  await page.getByLabel("Product name").fill(query);
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page.getByRole("heading", { name: "Find your product" }).waitFor();
}

async function imageReview(page) {
  await page.getByRole("button", { name: "Check a label image" }).first().click();
  await page.locator('input[type="file"]').setInputFiles(inputImage);
  await page.getByRole("button", { name: "Extract ingredients" }).click();
  await page.getByRole("heading", { name: "Review the ingredients" }).waitFor();
}

async function temporaryAssessment(page) {
  await imageReview(page);
  await page.getByRole("button", { name: "Assess ingredients" }).click();
  await page.getByText("Save this product", { exact: true }).waitFor();
}

await mkdir(outputDirectory, { recursive: true });
await writeFile(
  inputImage,
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=",
    "base64",
  ),
);

const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const mobile of [false, true]) {
    let opened = await openPage(browser, { mobile });
    await screenshot(opened.page, mobile ? "check-mobile" : "check-desktop", mobile);
    await opened.context.close();

    opened = await openPage(browser, { mobile });
    await productResults(opened.page);
    if (!mobile) await screenshot(opened.page, "results-desktop");
    await opened.page.getByText("Oat biscuits", { exact: true }).click();
    await opened.page.getByText("Mashbooh", { exact: true }).waitFor();
    await screenshot(opened.page, mobile ? "assessment-mobile" : "assessment-desktop", mobile);
    await opened.context.close();

    opened = await openPage(browser, { mobile });
    await imageReview(opened.page);
    await screenshot(opened.page, mobile ? "review-mobile" : "review-desktop", mobile);
    await opened.context.close();

    opened = await openPage(browser, { mobile });
    await temporaryAssessment(opened.page);
    if (!mobile) await screenshot(opened.page, "temporary-desktop");
    await opened.page.getByRole("button", { name: "Save this product" }).click();
    await opened.page.getByRole("heading", { name: "Save this product" }).waitFor();
    await screenshot(opened.page, mobile ? "save-mobile" : "save-desktop", mobile);
    await opened.context.close();

    opened = await openPage(browser, { mobile, sessionKind: "member" });
    await opened.page.getByRole("tab", { name: "Shopping list" }).click();
    await opened.page.getByRole("heading", { name: "Shopping list" }).waitFor();
    await screenshot(opened.page, mobile ? "list-mobile" : "list-desktop", mobile);
    await opened.context.close();

    opened = await openPage(browser, { mobile, sessionKind: "admin" });
    await opened.page.getByRole("tab", { name: "Admin" }).click();
    await opened.page.getByRole("heading", { name: "Stored assessments" }).waitFor();
    await screenshot(opened.page, mobile ? "admin-mobile" : "admin-desktop", mobile);
    await opened.context.close();
  }

  let opened = await openPage(browser);
  await opened.page.getByRole("button", { name: "Sign in" }).click();
  await opened.page.getByRole("heading", { name: "Sign in to EatingHalal" }).waitFor();
  await screenshot(opened.page, "account-desktop");
  await opened.context.close();

  opened = await openPage(browser);
  await productResults(opened.page, "unknown product");
  await screenshot(opened.page, "empty-desktop");
  await opened.context.close();

  opened = await openPage(browser);
  await productResults(opened.page);
  await opened.page.getByText("Simple oat drink", { exact: true }).click();
  await opened.page.getByText("Halal", { exact: true }).waitFor();
  await screenshot(opened.page, "halal-desktop");
  await opened.context.close();

  opened = await openPage(browser);
  await opened.page.getByRole("button", { name: "Check a label image" }).first().click();
  await opened.page.getByRole("heading", { name: "Check a label image" }).waitFor();
  await screenshot(opened.page, "image-desktop");
  await opened.context.close();
} finally {
  await browser.close();
}

console.log("Captured current UI documentation mockups in " + outputDirectory);
