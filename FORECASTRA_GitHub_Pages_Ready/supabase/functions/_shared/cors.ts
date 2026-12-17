export const ALLOWED_ORIGINS = new Set([
  "https://forecastra.onrender.com",
  "https://muhamadroshan07-coder.github.io",
]);

export function isAllowedOrigin(origin: string | null): boolean {
  return typeof origin === "string" && ALLOWED_ORIGINS.has(origin);
}

export async function withOriginCors(
  request: Request,
  handler: () => Promise<Response>,
): Promise<Response> {
  const response = await handler();
  const headers = new Headers(response.headers);
  const origin = request.headers.get("origin");

  headers.delete("Access-Control-Allow-Origin");
  if (isAllowedOrigin(origin)) headers.set("Access-Control-Allow-Origin", origin);

  const vary = (headers.get("Vary") || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (!vary.some((value) => value.toLowerCase() === "origin")) vary.push("Origin");
  headers.set("Vary", vary.join(", "));

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
