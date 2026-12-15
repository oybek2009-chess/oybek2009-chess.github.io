// Deep links to one project's details: #project/<id> (an optional trailing slash is fine).
export function parseProjectHash(hash, ids) {
  const m = /^#project\/([\w-]+)\/?$/.exec(hash || '');
  return m && ids.includes(m[1]) ? m[1] : null;
}

export function projectHash(id) {
  return `#project/${id}`;
}
