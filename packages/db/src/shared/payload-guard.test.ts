// Guards: deeply nested or ADR 0014 sensitive keys bypassing the job/outbox payload guard.
import { describe, expect, it } from "vitest";
import { guardPayload } from "./payload-guard.ts";

describe("guardPayload", () => {
  it("fails closed when nesting exceeds the maximum depth", () => {
    let nested: Record<string, unknown> = { body: "secret" };
    for (let i = 0; i < 22; i += 1) nested = { child: nested };
    expect(guardPayload(nested).ok).toBe(false);
  });

  it.each([
    "subject",
    "snippet",
    "filename",
    "unsubscribe",
    "token",
    "secret",
    "password",
    "authorization",
    "cookie",
    "from",
    "to",
    "sender",
    "email",
    "address",
    "url",
  ])("rejects ADR 0014 key %s", (key) => {
    expect(guardPayload({ [key]: "value" }).ok).toBe(false);
  });

  it("allows safe hash and identifier keys", () => {
    expect(guardPayload({ accountId: "a1", senderHash: "h1", count: 3 }).ok).toBe(true);
  });
});
