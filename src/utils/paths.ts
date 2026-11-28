export function getDirectoryPrefix(): string {
  if (typeof window === 'undefined') return '';
  const path = window.location.pathname;
  const stripped = path
    .replace(/\/api\/interactions(?:\/index\.html|\.html)?\/?$/i, '')
    .replace(/\/(?:index|linked-roles|interactions|terms|privacy)(?:\.html)?\/?$/i, '');
  if (stripped === '' || stripped === '/') {
    return '';
  }
  return stripped.endsWith('/') ? stripped.slice(0, -1) : stripped;
}

export function resolveAppPath(subpath: string): string {
  const clean = subpath.startsWith('/') ? subpath : `/${subpath}`;
  return `${getDirectoryPrefix()}${clean}`;
}
