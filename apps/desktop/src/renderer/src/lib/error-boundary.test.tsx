// @vitest-environment jsdom
import { I18nProvider } from "@pochimail/ui/i18n/i18n-provider.tsx";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { AppErrorBoundary } from "./error-boundary.tsx";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function Broken(): never {
  throw new TypeError("screen failed");
}

// Guards: a rename of the logged event blinding the E2E smoke, or raw error messages leaking sensitive content (ADR 0014).
it("logs a render failure as the renderer-error event without the raw message or stack", () => {
  const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(
    <I18nProvider locale="en">
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>
    </I18nProvider>,
  );
  const events = logged.mock.calls.flatMap(([line]) => {
    try {
      return [
        JSON.parse(String(line)) as {
          event?: string;
          cause?: string;
          message?: string;
          stack?: string;
        },
      ];
    } catch {
      return [];
    }
  });
  expect(events).toContainEqual(
    expect.objectContaining({
      event: "renderer-error",
      cause: "TypeError",
    }),
  );
  expect(JSON.stringify(events)).not.toContain("screen failed");
});

// Guards: a crash screen that leaks raw error messages or offers no way forward.
it("shows plain words with one action and keeps only the error type behind Show details", () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  render(
    <I18nProvider locale="en">
      <AppErrorBoundary>
        <Broken />
      </AppErrorBoundary>
    </I18nProvider>,
  );
  expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  expect(screen.queryByText("screen failed")).toBeNull();
  expect(screen.queryByText("TypeError")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Show details" }));
  expect(screen.getByText("TypeError")).toBeTruthy();
  expect(screen.queryByText("screen failed")).toBeNull();
});
