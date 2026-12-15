import { publicAddress, sourceUrl } from './source-fetch';

describe('source fetch', () => {
  it('encodes searches and limits destinations to public HTTPS', () => {
    expect(
      sourceUrl('https://example.org/q?t={title}', 'A&B').searchParams.get('t'),
    ).toBe('A&B');
    expect(() => sourceUrl('https://{title}/x', 'example.org')).toThrow();
    expect(() => sourceUrl('http://example.org', '')).toThrow();
    for (const address of [
      '127.0.0.1',
      '10.0.0.1',
      '::1',
      '::ffff:127.0.0.1',
      '169.254.169.254',
    ])
      expect(publicAddress(address)).toBe(false);
    expect(publicAddress('8.8.8.8')).toBe(true);
  });
});
