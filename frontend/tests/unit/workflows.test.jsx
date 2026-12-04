import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material";
import { beforeEach, expect, test, vi } from "vitest";
import App from "../../src/App.jsx";
import { theme } from "../../src/theme.js";

const product = {
  id: "product",
  name: "Oat Drink",
  brand: "Example Foods",
  ingredients: "Oats, water, salt",
  source: "test",
  imageUrl: "https://images.example/oat-drink.jpg",
};
const stored = {
  id: "assessment",
  product,
  verdict: "Halal",
  justification: "No prohibited ingredient identified.",
  persisted: true,
  confidence: 0.9,
  limitations: "Screening only.",
  assessedAt: "2026-01-01T00:00:00Z",
  formattedIngredients: "Oats, water, salt.",
};
let state;
let fetch;
beforeEach(() => {
  window.history.replaceState({}, "", "/");
  state = {
    username: "member",
    entries: [],
    saves: [],
    confirmations: [],
    adminDeleted: false,
    failList: false,
  };
  fetch = vi.fn(async (path, options = {}) => {
    const method = options.method || "GET";
    let value;
    if (path === "/api/session")
      value = {
        username: state.username,
        admin: state.username === "admin",
        demo: false,
        csrfHeader: "X-CSRF-TOKEN",
        csrfToken: "test-token",
      };
    else if (path === "/api/login") {
      state.username = options.body.get("username");
      value = {};
    } else if (path === "/api/logout") {
      state.username = "";
      value = {};
    } else if (path.startsWith("/api/products?"))
      value = { products: [product] };
    else if (path === "/api/products/product/images")
      value = [
        { role: "FRONT", url: "/api/products/product/images/front" },
        {
          role: "PACKAGING",
          url: "/api/products/product/images/packaging",
        },
      ];
    else if (
      path === "/api/admin/assessments/assessment" &&
      method === "DELETE"
    ) {
      state.adminDeleted = true;
      return new Response(null, { status: 204 });
    } else if (
      path === "/api/products/product/assessment" ||
      path === "/api/admin/assessments/assessment"
    )
      value = stored;
    else if (path.startsWith("/api/admin/assessments?"))
      value = state.adminDeleted ? [] : [stored];
    else if (path.startsWith("/api/me/shopping-list/entries")) {
      if (method === "GET" && state.failList)
        return new Response(
          JSON.stringify({ message: "List service unavailable." }),
          { status: 503 },
        );
      if (method === "POST")
        state.entries.push({
          id: "entry",
          product,
          quantity: 1,
          verdict: "Halal",
        });
      if (method === "PATCH")
        state.entries[0].quantity = JSON.parse(options.body).quantity;
      if (method === "DELETE") state.entries = [];
      value = state.entries;
    } else if (path === "/api/photos")
      value = {
        ingredients: { value: "Oats, sugar" },
        productName: { value: "Oat Drink" },
        missingFields: [],
        rawText: "OATS.SUGAR",
        formattedText: "Ingredients: oats, sugar.",
      };
    else if (path === "/api/photos/assess") {
      state.confirmations.push(JSON.parse(options.body));
      value = {
        ...stored,
        persisted: false,
        formattedIngredients: "Oats, salt.",
      };
    } else if (path === "/api/photos/save") {
      state.saves.push(options.body);
      value = stored;
    } else throw new Error("Unexpected test request: " + path);
    return new Response(JSON.stringify(value));
  });
  vi.stubGlobal("fetch", fetch);
});

const navigation = () =>
  within(screen.getByRole("tablist", { name: "Main navigation" }));

async function open() {
  render(
    <ThemeProvider theme={theme}>
      <App />
    </ThemeProvider>,
  );
  await waitFor(() =>
    expect(
      navigation().getByRole("tab", { name: "Shopping list" }),
    ).toBeEnabled(),
  );
}
async function login(username) {
  await userEvent.click(
    screen.getByRole("button", { name: "Sign in", exact: true }),
  );
  const dialog = screen.getByRole("dialog");
  await userEvent.type(within(dialog).getByLabelText(/Username/), username);
  await userEvent.type(
    within(dialog).getByLabelText(/Password/),
    "test-password",
  );
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Sign in", exact: true }),
  );
  await screen.findByRole("button", { name: username, exact: true });
}

test("search, stored assessment and shopping-list changes use the API", async () => {
  await open();
  await userEvent.type(screen.getByLabelText(/Product name/), "Oat Drink");
  await userEvent.click(
    screen.getByRole("button", { name: "Search", exact: true }),
  );
  expect(
    await screen.findByRole("img", { name: "Oat Drink" }),
  ).toHaveAttribute("src", "https://images.example/oat-drink.jpg");
  await userEvent.click(
    await screen.findByRole("button", { name: /Oat Drink/ }),
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Add to shopping list" }),
  );
  await screen.findByText("Product added to your shopping list.");
  await userEvent.click(
    navigation().getByRole("tab", { name: "Shopping list" }),
  );
  const quantity = await screen.findByLabelText("Quantity for Oat Drink");
  await userEvent.clear(quantity);
  await userEvent.type(quantity, "3");
  await userEvent.click(screen.getByRole("button", { name: "Save quantity" }));
  await screen.findByText("Quantity saved.");
  expect(state.entries[0].quantity).toBe(3);
  await userEvent.click(
    screen.getByRole("button", { name: "Remove Oat Drink" }),
  );
  await screen.findByText("Your shopping list is empty.");
  expect(state.entries).toEqual([]);
});

test("reopening the list refreshes data and a read failure has a recoverable state", async () => {
  await open();
  state.entries = [
    {
      id: "entry",
      product,
      quantity: 7,
      verdict: "Mashbooh",
      needsReview: true,
    },
  ];
  await userEvent.click(
    navigation().getByRole("tab", { name: "Shopping list" }),
  );
  expect(await screen.findByLabelText("Quantity for Oat Drink")).toHaveValue(7);
  expect(screen.getByText("Mashbooh · Review required")).toBeVisible();
  await userEvent.click(
    navigation().getByRole("tab", { name: "Check a product" }),
  );
  state.failList = true;
  await userEvent.click(
    navigation().getByRole("tab", { name: "Shopping list" }),
  );
  await screen.findByText("Your shopping list could not be loaded.");
  expect(
    screen.queryByText("Your shopping list is empty."),
  ).not.toBeInTheDocument();
  expect(
    screen.queryByLabelText("Quantity for Oat Drink"),
  ).not.toBeInTheDocument();
  state.failList = false;
  await userEvent.click(
    screen.getByRole("button", { name: "Retry shopping list" }),
  );
  expect(await screen.findByLabelText("Quantity for Oat Drink")).toHaveValue(7);
});

test("admin deep-link sign-in loads records and sign-out removes the assessment", async () => {
  state.username = "";
  window.history.replaceState({}, "", "/#admin");
  await open();
  await login("admin");
  const table = await screen.findByRole("table", {
    name: "Stored assessments",
  });
  expect(
    within(table).getByRole("img", { name: "Oat Drink" }),
  ).toHaveAttribute("src", product.imageUrl);
  await userEvent.click(
    within(table).getByRole("button", { name: "Review Oat Drink" }),
  );
  await screen.findByRole("region", { name: "Assessment details" });
  await userEvent.click(
    screen.getByRole("button", { name: "admin", exact: true }),
  );
  await userEvent.click(
    screen.getByRole("button", { name: "Sign out", exact: true }),
  );
  await screen.findByRole("button", { name: "Sign in", exact: true });
  expect(
    screen.queryByRole("region", { name: "Assessment details" }),
  ).not.toBeInTheDocument();
});

test("an admin can confirm deletion of a stored assessment", async () => {
  state.username = "admin";
  await open();
  await userEvent.click(navigation().getByRole("tab", { name: "Admin" }));
  const table = await screen.findByRole("table", { name: "Stored assessments" });
  await userEvent.click(
    within(table).getByRole("button", { name: "Review Oat Drink" }),
  );
  await userEvent.click(
    await screen.findByRole("button", { name: "Delete assessment" }),
  );
  const dialog = screen.getByRole("dialog", {
    name: "Delete stored assessment?",
  });
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Delete assessment" }),
  );
  expect(
    await screen.findByText("No matching assessments. Try another product name or status."),
  ).toBeVisible();
  expect(state.adminDeleted).toBe(true);
});

test("reviewed image ingredients stay temporary until an explicit complete save", async () => {
  await open();
  await userEvent.click(
    screen.getByRole("button", { name: "Check a label image", exact: true }),
  );
  const file = new File(["test upload content"], "label.png", {
    type: "image/png",
  });
  await userEvent.upload(screen.getByLabelText("Ingredients image"), file);
  await userEvent.click(
    screen.getByRole("button", { name: "Extract ingredients" }),
  );
  const ingredients = await screen.findByRole("textbox", {
    name: /Ingredients/,
  });
  await userEvent.clear(ingredients);
  await userEvent.type(ingredients, "Oats, salt");
  await userEvent.click(
    screen.getByRole("button", { name: "Assess ingredients" }),
  );
  await screen.findByText("Oats, salt.");
  expect(state.confirmations[0].ingredients).toBe("Oats, salt");
  expect(state.saves).toHaveLength(0);
  await userEvent.click(
    screen.getByRole("button", { name: "Save this product" }),
  );
  const dialog = screen.getByRole("dialog", { name: /Save this product/ });
  await userEvent.type(
    within(dialog).getByLabelText(/Product description/),
    "Test packet",
  );
  await userEvent.upload(
    within(dialog).getByLabelText("Product front view"),
    file,
  );
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Save product", exact: true }),
  );
  await waitFor(() => expect(state.saves).toHaveLength(1));
  expect(state.saves[0].get("ingredients")).toBe("Oats, salt");
  expect(state.saves[0].get("packagingView")).toBeInstanceOf(File);
  await screen.findByText("Stored assessment");
  await userEvent.click(
    await screen.findByRole("button", { name: "View front view full size" }),
  );
  const imageDialog = screen.getByRole("dialog", { name: "Front view" });
  expect(
    within(imageDialog).getByRole("img", { name: "Front view full size" }),
  ).toHaveAttribute("src", "/api/products/product/images/front");
});
