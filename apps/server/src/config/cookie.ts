export function parseCookieHeader(
  cookieHeader: string | undefined,
): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }

  return Object.fromEntries(
    cookieHeader.split(";").map((part) => {
      const [rawKey, ...rawValue] = part.trim().split("=");
      return [
        decodeURIComponent(rawKey ?? ""),
        decodeURIComponent(rawValue.join("=") ?? ""),
      ];
    }),
  );
}

export function serializeCookie(
  name: string,
  value: string,
  options: {
    httpOnly?: boolean;
    secure?: boolean;
    sameSite?: "lax" | "strict" | "none";
    maxAge?: number;
    path?: string;
  },
) {
  const segments = [`${encodeURIComponent(name)}=${encodeURIComponent(value)}`];
  if (options.httpOnly) segments.push("HttpOnly");
  if (options.secure) segments.push("Secure");
  if (options.sameSite) segments.push(`SameSite=${options.sameSite}`);
  if (options.maxAge !== undefined)
    segments.push(`Max-Age=${Math.trunc(options.maxAge)}`);
  segments.push(`Path=${options.path ?? "/"}`);
  return segments.join("; ");
}
