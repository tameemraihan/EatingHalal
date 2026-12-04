import React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material";
import { expect, test, vi } from "vitest";
import Assessment from "../../src/pages/Assessment.jsx";
import { theme } from "../../src/theme.js";

const assessment = {
  id: "assessment",
  product: {
    id: "product",
    name: "Example biscuits",
    ingredients: "oats,sugar",
    source: "Uploaded packaging image (not saved)",
  },
  verdict: "Halal",
  persisted: false,
  justification: "No prohibited ingredient identified.",
  confidence: 0.9,
  limitations: "Ingredient screening.",
  assessedAt: "2026-01-01T00:00:00Z",
  formattedIngredients: "Oats, sugar.",
};
function show(value = assessment, extra = {}) {
  render(
    <ThemeProvider theme={theme}>
      <Assessment
        assessment={value}
        entries={[]}
        session={{ username: "member" }}
        {...extra}
      />
    </ThemeProvider>,
  );
}

test("shows formatted ingredients and saves only through the explicit action", async () => {
  const onSave = vi.fn();
  show(assessment, { onSave });
  expect(screen.getByText("Oats, sugar.")).toBeVisible();
  expect(screen.queryByText("Temporary result")).not.toBeInTheDocument();
  expect(screen.queryByText(/not saved/)).not.toBeInTheDocument();
  expect(onSave).not.toHaveBeenCalled();
  await userEvent.click(
    screen.getByRole("button", { name: "Save this product" }),
  );
  expect(onSave).toHaveBeenCalledTimes(1);
});

test("legacy ingredient data remains readable and duplicate list additions are blocked", () => {
  show(
    { ...assessment, persisted: true, formattedIngredients: null },
    { entries: [{ product: { id: "product" } }] },
  );
  expect(screen.getByText("oats,sugar")).toBeVisible();
  expect(
    screen.getByRole("button", { name: "Already in shopping list" }),
  ).toBeDisabled();
});

test("prohibited evidence is identified and a non-Halal result cannot be added", () => {
  show({
    ...assessment,
    verdict: "Haram",
    persisted: true,
    flaggedIngredients: [
      { ingredient: "Pork", classification: "PROHIBITED", evidence: "pork" },
    ],
  });
  expect(screen.getByText("Prohibited")).toBeVisible();
  expect(
    screen.queryByRole("button", { name: "Add to shopping list" }),
  ).not.toBeInTheDocument();
});

test("an admin must confirm before deleting a stored assessment", async () => {
  const onDelete = vi.fn();
  show(
    { ...assessment, persisted: true },
    { admin: true, onDelete, session: { username: "admin", admin: true } },
  );
  expect(
    screen.queryByRole("button", { name: "Add to shopping list" }),
  ).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "Delete assessment" }),
  );
  let dialog = screen.getByRole("dialog", {
    name: "Delete stored assessment?",
  });
  await userEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
  expect(onDelete).not.toHaveBeenCalled();

  await userEvent.click(
    screen.getByRole("button", { name: "Delete assessment" }),
  );
  dialog = screen.getByRole("dialog", { name: "Delete stored assessment?" });
  await userEvent.click(
    within(dialog).getByRole("button", { name: "Delete assessment" }),
  );
  expect(onDelete).toHaveBeenCalledWith("assessment");
});

test("saved product images open from the gallery at full size", async () => {
  show(
    { ...assessment, persisted: true },
    {
      images: [
        { role: "FRONT", url: "/api/products/product/images/front" },
        {
          role: "PACKAGING",
          url: "/api/products/product/images/packaging",
        },
      ],
    },
  );
  expect(screen.getByText("Product images")).toBeVisible();
  await userEvent.click(
    screen.getByRole("button", {
      name: "View packaging information full size",
    }),
  );
  const dialog = screen.getByRole("dialog", { name: "Packaging information" });
  expect(
    within(dialog).getByRole("img", {
      name: "Packaging information full size",
    }),
  ).toHaveAttribute("src", "/api/products/product/images/packaging");
});
