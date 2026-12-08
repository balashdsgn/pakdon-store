import { demoAccess } from "./demo";
import { authorizedSource } from "./image-access";

export function requestAccess(request: Request) {
  const demo = process.env.NEXT_PUBLIC_DEMO === "true";
  const production = process.env.NODE_ENV === "production";
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const requirePassword = demo && process.env.DEMO_PUBLIC_ACCESS !== "true";
  const credentials = requirePassword ? process.env.DEMO_BASIC_AUTH : undefined;
  const url = new URL(request.url);
  const asset =
    credentials &&
    ["GET", "HEAD"].includes(request.method) &&
    authorizedSource(url, credentials);
  const access = asset
    ? "allow"
    : demoAccess(request.headers.get("authorization"), {
        demo: requirePassword,
        production,
        credentials,
        site,
        localPreview: process.env.DEMO_LOCAL_PREVIEW === "true",
      });
  const headers = new Headers();
  if (demo) headers.set("X-Robots-Tag", "noindex, nofollow");
  if (production && (site.startsWith("https://") || url.protocol === "https:"))
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  if (credentials || access !== "allow")
    headers.set("Cache-Control", "private, no-store");
  if (access === "challenge")
    headers.set(
      "WWW-Authenticate",
      'Basic realm="Pakdon Demo", charset="UTF-8"',
    );
  if (access === "allow") return { headers, credentials };
  const error =
    access === "challenge"
      ? "Введите пароль для просмотра демо."
      : "Доступ к демонстрации ещё не настроен.";
  return {
    headers,
    denied: Response.json(
      { error },
      { status: access === "challenge" ? 401 : 503, headers },
    ),
  };
}

// Keep these route bodies streaming to the byte limiter. Next Proxy otherwise
// clones/truncates the stream before the handler, losing the true chunked length.
export function protectedJson(handler: (req: Request) => Promise<Response>) {
  return async (request: Request) => {
    const gate = requestAccess(request);
    if (gate.denied) return gate.denied;
    const response = await handler(request);
    for (const [key, value] of gate.headers) response.headers.set(key, value);
    return response;
  };
}
