import { beforeEach, expect, test, vi } from "vitest";

let api;
beforeEach(async () => {
  vi.resetModules();
  api = await import("../../src/api.js");
});

test("session CSRF token accompanies writes and empty successful responses are accepted", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          csrfHeader: "X-CSRF-TOKEN",
          csrfToken: "session-token",
        }),
      ),
    )
    .mockResolvedValueOnce(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);
  await api.getSession();
  await expect(
    api.request("/api/me/shopping-list/entries/entry", { method: "DELETE" }),
  ).resolves.toBeNull();
  expect(fetch.mock.calls[1][1]).toMatchObject({
    credentials: "same-origin",
    headers: { "X-CSRF-TOKEN": "session-token" },
  });
});

test("service errors and authentication failures retain an actionable explanation", async () => {
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Image cannot be read." }), {
          status: 422,
        }),
      )
      .mockResolvedValueOnce(new Response("", { status: 401 })),
  );
  await expect(api.request("/api/photos")).rejects.toThrow(
    "Image cannot be read.",
  );
  await expect(api.request("/api/me/shopping-list/entries")).rejects.toThrow(
    "Please sign in",
  );
});

test("invalid or oversized uploads are rejected before a request is sent", () => {
  expect(
    api.validateImage(new File(["data"], "photo.heic", { type: "image/heic" })),
  ).toContain("HEIC");
  expect(
    api.validateImage(new File([], "empty.png", { type: "image/png" })),
  ).toContain("empty");
  expect(
    api.validateImage({ type: "image/png", size: 6 * 1024 * 1024 }),
  ).toContain("5 MB");
  expect(
    api.validateImage(new File(["data"], "label.png", { type: "image/png" })),
  ).toBe("");
});
