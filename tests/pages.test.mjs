// Run with `npm test`. Google checks these addresses, so each must be served, with or without a final slash.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('the legal pages have their own addresses, and the home page links to them', () => {
  const rules = read('public/_redirects').split(/\r?\n/);
  for (const page of ['privacy', 'terms', 'delete-account']) {
    assert.ok(rules.includes(`/${page} / 200`), page);
    assert.ok(rules.includes(`/${page}/ /${page} 301`), `${page}/`);
  }
  for (const file of ['index.html', 'src/components/HomePage.tsx']) assert.match(read(file), /<a href="\/privacy">[^]*<a href="\/terms">/, file);
});
