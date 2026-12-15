import { parseCandidates, validateMapping } from './metadata-parser';

describe('metadata parser', () => {
  const mapping = {
    items: 'results',
    title: 'name',
    authors: 'authors',
    status: 'status',
  };
  it('returns every titled JSON candidate, including a single item, as a list', () => {
    const items = [
      { name: 'A', authors: ['X', 'X'], status: 'complete' },
      { name: 'B' },
    ];
    const parse = (results: unknown[]) =>
      parseCandidates({ type: 'json', mapping }, JSON.stringify({ results }));
    expect(parse(items)).toEqual([
      { title: 'A', authors: ['X'] },
      { title: 'B' },
    ]);
    expect(parse(items.slice(1))).toEqual([{ title: 'B' }]);
    expect(parse([])).toEqual([]);
    expect(() => parse([{ unknown: true }])).toThrow('mapping');
  });
  it('extracts text within each HTML result', () => {
    expect(
      parseCandidates(
        {
          type: 'html',
          mapping: { items: 'article', title: 'h2', genres: '.genre' },
        },
        '<article><h2>A &amp; B</h2><i class="genre">Comedy</i></article>',
      ),
    ).toEqual([{ title: 'A & B', genres: ['Comedy'] }]);
    expect(() => validateMapping('html', { title: 'h1' })).toThrow();
  });
});
