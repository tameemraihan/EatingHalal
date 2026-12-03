import React from "react";
import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ThemeProvider } from "@mui/material";
import { beforeEach, expect, test, vi } from "vitest";
import App from "../../src/App.jsx";
import SaveProductDialog from "../../src/components/SaveProductDialog.jsx";
import { theme } from "../../src/theme.js";

function viewport(initialWidth) {
  let width = initialWidth;
  const subscriptions = [];
  vi.stubGlobal("matchMedia", (query) => {
    const listeners = new Set();
    const matches = () => {
      const minimum = query.match(/min-width:\s*([\d.]+)px/);
      const maximum = query.match(/max-width:\s*([\d.]+)px/);
      return (
        (!minimum || width >= Number(minimum[1])) &&
        (!maximum || width <= Number(maximum[1]))
      );
    };
    const media = {
      media: query,
      get matches() {
        return matches();
      },
      addEventListener: (_type, listener) => listeners.add(listener),
      removeEventListener: (_type, listener) => listeners.delete(listener),
      addListener: (listener) => listeners.add(listener),
      removeListener: (listener) => listeners.delete(listener),
    };
    subscriptions.push({ media, listeners });
    return media;
  });
  return (nextWidth) =>
    act(() => {
      width = nextWidth;
      for (const { media, listeners } of subscriptions)
        for (const listener of listeners)
          listener({ matches: media.matches, media: media.media });
    });
}

const assessment = {
  id: "assessment",
  product: {
    id: "product",
    name: "Oat Drink",
    brand: "Example Foods",
    ingredients: "Oats, salt",
    source: "test",
  },
  persisted: true,
  verdict: "Halal",
  confidence: 0.9,
  justification: "No concerns.",
  limitations: "Screening only.",
  assessedAt: "2026-01-01T00:00:00Z",
};
beforeEach(() => window.history.replaceState({}, "", "/"));

test.each([320, 390, 768, 1024, 1440])(
  "navigation and admin review work in the %ipx responsive mode",
  async (width) => {
    viewport(width);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (path) => {
        if (path === "/api/session")
          return new Response(
            JSON.stringify({
              username: "admin",
              admin: true,
              csrfHeader: "X-CSRF-TOKEN",
              csrfToken: "test",
            }),
          );
        if (path === "/api/me/shopping-list/entries") return new Response("[]");
        if (path.startsWith("/api/admin/assessments?"))
          return new Response(JSON.stringify([assessment]));
        if (path === "/api/admin/assessments/assessment")
          return new Response(JSON.stringify(assessment));
        throw new Error("Unexpected test request: " + path);
      }),
    );
    render(
      <ThemeProvider theme={theme}>
        <App />
      </ThemeProvider>,
    );
    const navigation = await screen.findByRole("tablist", {
      name: width < 1200 ? "Mobile navigation" : "Main navigation",
    });
    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    const admin = await within(navigation).findByRole("tab", {
      name: "Admin",
      exact: true,
    });
    await waitFor(() => expect(admin).toBeEnabled());
    await userEvent.click(admin);
    const results = await screen.findByRole(width < 1200 ? "list" : "table", {
      name: "Stored assessments",
    });
    await userEvent.click(
      within(results).getByRole("button", { name: "Review Oat Drink" }),
    );
    expect(
      await screen.findByRole("region", { name: "Assessment details" }),
    ).toHaveTextContent("Oat Drink");
  },
);

test("phone save form switches to tablet mode without losing edits", async () => {
  const resize = viewport(390);
  render(
    <ThemeProvider theme={theme}>
      <SaveProductDialog
        open
        draft={{ productName: "Oat Drink" }}
        session={{ username: "member" }}
        onClose={vi.fn()}
        onSave={vi.fn()}
      />
    </ThemeProvider>,
  );
  let dialog = screen.getByRole("dialog", { name: /Save this product/ });
  expect(dialog).toHaveClass("MuiDialog-paperFullScreen");
  await userEvent.clear(within(dialog).getByLabelText(/Product name/));
  await userEvent.type(
    within(dialog).getByLabelText(/Product name/),
    "Edited product",
  );
  resize(768);
  dialog = screen.getByRole("dialog", { name: /Save this product/ });
  expect(dialog).not.toHaveClass("MuiDialog-paperFullScreen");
  expect(within(dialog).getByLabelText(/Product name/)).toHaveValue(
    "Edited product",
  );
  expect(within(dialog).getByRole("button", { name: "Cancel" })).toBeVisible();
  expect(
    within(dialog).getByLabelText("Product front view"),
  ).toBeInTheDocument();
});
