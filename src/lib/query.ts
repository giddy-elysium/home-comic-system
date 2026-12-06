export type Query = Record<string, string | undefined>;

export function hrefWith(path: string, query: Query, changes: Query) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...query, ...changes })) {
    if (value) params.set(key, value);
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}

export function pickString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
