export class RequestError extends Error {
  constructor(public readonly status: number) { super("Request rejected"); }
}
export function queryValue(originalUrl: string, key?: string): string | undefined {
  const index = originalUrl.indexOf("?");
  if (index < 0 || index === originalUrl.length - 1) return undefined;
  const raw = originalUrl.slice(index + 1);
  if (raw.length > 12000) throw new RequestError(400);
  const parts = raw.split("&");
  if (parts.length !== 1 || !key) throw new RequestError(400);
  const pair = parts[0];
  const eq = pair.indexOf("=");
  try {
    const decode = (v: string) => decodeURIComponent(v.replace(/\+/g, " "));
    if (decode(eq < 0 ? pair : pair.slice(0, eq)) !== key) throw new RequestError(400);
    return decode(eq < 0 ? "" : pair.slice(eq + 1));
  } catch { throw new RequestError(400); }
}
export function searchText(input: string | undefined): string {
  const value = input ?? "";
  if (value.length > 120 || value.includes("\0") || value.includes("\r") || /[\uD800-\uDFFF]/u.test(value)) throw new RequestError(400);
  return value;
}
export function messageText(input: unknown): string {
  if (typeof input !== "object" || input === null || Array.isArray(input) ||
      Object.keys(input).length !== 1 || !Object.hasOwn(input,"text")) throw new RequestError(400);
  const value = (input as { text: unknown }).text;
  if (typeof value !== "string" || value.length > 1000 || !value.trim() || value.includes("\0") || /[\uD800-\uDFFF]/u.test(value)) throw new RequestError(400);
  return value;
}
export function duration(input: string | undefined): number {
  if (input === undefined) return 3;
  if (!/^(?:[1-9]|[1-5][0-9]|60)$/.test(input)) throw new RequestError(400);
  return Number(input);
}
export const navigation = new Map([
  ["overview", { path: "/lab/navigation/overview", label: "Overview" }],
  ["review", { path: "/lab/navigation/review", label: "Review" }],
]);
export function destination(input: string | undefined) {
  const target = navigation.get(input ?? "overview");
  if (!target) throw new RequestError(400);
  return target;
}
