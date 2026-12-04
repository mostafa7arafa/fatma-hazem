export function withBase(path: string): string {
  const rawBase = import.meta.env.BASE_URL ?? '/';
  const base = `${rawBase.replace(/\/+$/, '')}/`;
  const normalizedPath = path.replace(/^\/+/, '');
  return `${base}${normalizedPath}`;
}
