import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { parseLegacyRoster } from '../../packages/party/src/migration';
import families from '../fixtures/families';

function relativeImportGraph(entry: string) {
  const seen = new Set<string>();
  function visit(file: string) {
    if (seen.has(file)) return;
    seen.add(file);
    if (!/\.[cm]?[jt]sx?$/.test(file)) return;
    const imports = ts.preProcessFile(readFileSync(file, 'utf8'), true, true).importedFiles;
    for (const reference of imports) {
      if (!reference.fileName.startsWith('.')) continue;
      const target = resolve(dirname(file), reference.fileName);
      const match = [
        target,
        target + '.ts',
        target + '.tsx',
        target + '.json',
        resolve(target, 'index.ts'),
      ].find((candidate) => existsSync(candidate) && /\.[cm]?[jt]sx?$|\.json$/.test(candidate));
      if (match) visit(match);
    }
  }
  visit(resolve(entry));
  return [...seen];
}

describe('production roster removal', () => {
  it('keeps the API independent of committed rosters and synthetic test data', () => {
    expect(existsSync('config/guests.json')).toBe(false);
    const graph = relativeImportGraph('apps/web/src/app/api/party/route.ts');
    expect(graph).toContain(resolve('packages/party/src/neon.ts'));
    expect(graph.some((file) => file.includes(`${sep}tests${sep}`))).toBe(false);
    expect(graph.some((file) => file.endsWith(`${sep}guests.json`))).toBe(false);
    expect(readFileSync('packages/party/src/state.ts', 'utf8')).not.toMatch(/config\/|fixtures\//);
  });

  it('validates explicitly supplied private migration data without any database connection', () => {
    expect(parseLegacyRoster(families)).toEqual(families);
    expect(() => parseLegacyRoster([])).toThrow();
    expect(() => parseLegacyRoster([families[0], families[0]])).toThrow();
    expect(() => parseLegacyRoster([{ ...families[0], slug: 'invalid' }])).toThrow();
  });
});
