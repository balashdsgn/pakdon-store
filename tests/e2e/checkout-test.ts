import { createHash } from "node:crypto";
import { test as base, expect } from "@playwright/test";

// Parallel buyers on the loopback QA server use separate RFC 3849 addresses.
export const test = base.extend({
  extraHTTPHeaders: async ({ baseURL }, supply, info) => {
    if (
      !baseURL ||
      !["localhost", "127.0.0.1", "[::1]"].includes(new URL(baseURL).hostname)
    )
      return supply({});
    const bytes = createHash("sha256")
      .update(info.project.name + info.testId + "/" + info.retry)
      .digest();
    await supply({
      "x-forwarded-for":
        "2001:db8::" +
        bytes.subarray(0, 2).toString("hex") +
        ":" +
        bytes.subarray(2, 4).toString("hex"),
    });
  },
});
export { expect };
export type { Page } from "@playwright/test";
