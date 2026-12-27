// Guards: createOutboxRelay counting rejected events as delivered.
import { EventError } from "@pochimail/kernel/errors";
import type { EventEnvelope } from "@pochimail/kernel/event";
import { WorkspaceId } from "@pochimail/kernel/ids";
import { err, ok, unwrap } from "@pochimail/kernel/result";
import { expect, it } from "vitest";
import { createOutboxRelay } from "./outbox-relay.ts";

it("counts rejected events under rejected and not under delivered", async () => {
  const records = [
    {
      id: "out_1",
      entry: {
        kind: "event" as const,
        event: {
          schemaVersion: 1,
          id: "evt_1",
          type: "Test",
          workspaceId: unwrap(WorkspaceId("wsp_1")),
          occurredAt: "2026-12-27T00:00:00.000Z",
          payload: {},
        } as EventEnvelope,
      },
    },
  ];
  let drained = false;
  const relay = createOutboxRelay({
    store: {
      pending: async () => {
        if (drained) return ok([]);
        drained = true;
        return ok(records);
      },
      markDelivered: async () => ok(undefined),
    },
    bus: {
      publish: async () => err(new EventError("rejected")),
      subscribe: () => () => undefined,
    },
    queue: {
      enqueue: async () => ok(undefined),
      claim: async () => ok(null),
      complete: async () => ok(undefined),
      fail: async () => ok(undefined),
    },
  });

  const report = unwrap(await relay.drain());
  expect(report).toEqual({ delivered: 0, rejected: 1 });
});
