import "@testing-library/jest-dom/vitest";
import { afterEach, vi } from "vitest";
import { cleanup } from "@testing-library/react";

window.scrollTo = vi.fn();
URL.createObjectURL = vi.fn(() => "blob:test-label");
URL.revokeObjectURL = vi.fn();
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
