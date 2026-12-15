// Project search for the Spotlight panel. Pure functions, no DOM: tests/spotlight.test.mjs runs them.

// Lower case, accents dropped, and every Uzbek apostrophe form (' ‘ ’ ʻ ʼ `) removed, so
// "o‘yin", "o'yin" and "OYIN" all read the same.
export function normalize(text) {
  return String(text)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/['‘’ʻʼ`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const text = (value, lang) => (typeof value === 'string' ? value : value[lang]);

// Every word of the query must appear somewhere in the project (titles in both languages,
// description, tags, category names). Ranked by how well the title matches; ties keep page order.
// An empty query returns every project.
export function searchProjects(query, projects, lang, catLabel = c => c) {
  const q = normalize(query);
  if (!q) return projects.map(project => ({ project, score: 0 }));
  const words = q.split(' ');
  const other = lang === 'uz' ? 'en' : 'uz';
  const results = [];
  for (const project of projects) {
    const title = normalize(project.title[lang]);
    const altTitle = normalize(project.title[other]);
    const haystack = [
      title,
      altTitle,
      normalize(project.desc[lang]),
      ...project.tags.map(tag => normalize(text(tag, lang))),
      ...project.cats.map(cat => normalize(catLabel(cat))),
    ].join(' | ');
    if (!words.every(word => haystack.includes(word))) continue;
    let score = 1;
    if (title.startsWith(q)) score += 100;
    else if (title.split(' ').some(w => w.startsWith(words[0]))) score += 50;
    else if (title.includes(q)) score += 30;
    if (altTitle.startsWith(q)) score += 20;
    else if (altTitle.includes(q)) score += 10;
    results.push({ project, score });
  }
  return results.sort((a, b) => b.score - a.score);
}
