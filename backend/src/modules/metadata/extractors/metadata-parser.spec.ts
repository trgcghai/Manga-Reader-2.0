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
  it.each([
    ['https://images.example', '/a.jpg', 'https://images.example/a.jpg'],
    ['', 'https://images.example/a.jpg', 'https://images.example/a.jpg'],
    ['base/', '/a.jpg', 'base//a.jpg'],
    ['base', 'https://other/a.jpg', 'basehttps://other/a.jpg'],
    ['base', '', undefined],
    ['base', null, undefined],
  ])(
    'combines prefix %p and mapped cover %p literally',
    (prefix, value, expected) => {
      const [match] = parseCandidates(
        {
          type: 'json',
          coverUrlPrefix: prefix,
          mapping: {
            items: 'hits',
            title: 'document.title',
            coverPath: 'document.poster',
          },
        },
        JSON.stringify({ hits: [{ document: { title: 'A', poster: value } }] }),
      );
      expect(match.coverPath).toBe(expected);
    },
  );
  it('extracts text within each HTML result', () => {
    expect(
      parseCandidates(
        {
          type: 'html',
          coverUrlPrefix: 'base/',
          mapping: {
            items: 'article',
            title: 'h2',
            genres: '.genre',
            coverPath: 'img.cover',
          },
        },
        '<article><img class="cover" src="a.jpg"><h2>A &amp; B</h2><i class="genre">Comedy</i></article>',
      ),
    ).toEqual([
      { title: 'A & B', genres: ['Comedy'], coverPath: 'base/a.jpg' },
    ]);
    expect(() => validateMapping('html', { title: 'h1' })).toThrow();
  });
});
