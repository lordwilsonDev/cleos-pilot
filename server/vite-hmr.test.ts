import { describe, expect, it } from "vitest";
import config from "../vite.config";

describe("Vite managed-preview HMR configuration", () => {
  it("uses secure WebSockets on the standard HTTPS port", () => {
    expect(config.server).toMatchObject({
      host: true,
      hmr: {
        protocol: "wss",
        clientPort: 443,
      },
    });
  });
});
