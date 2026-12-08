import { createHash, timingSafeEqual } from "node:crypto";

type DemoAccess = "allow" | "challenge" | "unconfigured";
export function demoAccess(
  authorization: string | null,
  settings: {
    demo: boolean;
    production: boolean;
    credentials?: string;
    localPreview: boolean;
    site: string;
  },
): DemoAccess {
  if (!settings.demo) return "allow";
  const credentials = settings.credentials;
  if (!credentials) {
    if (!settings.production) return "allow";
    if (settings.localPreview) {
      try {
        const site = new URL(settings.site);
        if (
          site.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname)
        )
          return "allow";
      } catch {
        /* Invalid public configuration stays closed. */
      }
    }
    return "unconfigured";
  }
  if (!/^[^:\r\n]+:[^\r\n]+$/.test(credentials)) return "unconfigured";
  const supplied = /^Basic (\S+)$/i.exec(authorization ?? "")?.[1];
  if (!supplied) return "challenge";
  const digest = (value: string) => createHash("sha256").update(value).digest();
  return timingSafeEqual(
    digest(supplied),
    digest(Buffer.from(credentials, "utf8").toString("base64")),
  )
    ? "allow"
    : "challenge";
}
