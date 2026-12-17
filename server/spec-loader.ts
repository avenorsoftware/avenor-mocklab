import { safeFetch } from "./network-policy";

const maxSpecBytes = 2 * 1024 * 1024;

export async function fetchSpec(sourceUrl: string) {
  let url: URL;
  try {
    url = new URL(sourceUrl);
  } catch {
    throw new Error("Enter a valid OpenAPI URL");
  }

  const response = await safeFetch(url, {
    headers: { accept: "application/yaml, application/json, text/yaml, text/plain, */*" },
    signal: AbortSignal.timeout(10_000)
  });

  if (!response.ok) {
    throw new Error(`The OpenAPI URL returned ${response.status}`);
  }

  const declaredSize = Number(response.headers.get("content-length") ?? 0);
  if (declaredSize > maxSpecBytes) throw new Error("The OpenAPI document exceeds 2 MB");

  const source = await response.text();
  if (Buffer.byteLength(source) > maxSpecBytes) throw new Error("The OpenAPI document exceeds 2 MB");
  return source;
}
