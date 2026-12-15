import transport from 'undici';
import {
  fetchCover,
  fetchSource,
  publicAddress,
  sourceUrl,
} from './source-fetch';

describe('source fetch', () => {
  afterEach(() => jest.restoreAllMocks());

  it('reads metadata through fetch and returns the response text', async () => {
    const fetch = jest
      .spyOn(transport, 'fetch')
      .mockResolvedValue(new transport.Response('{"data":[]}'));
    const url = new URL('https://8.8.8.8/search');
    await expect(fetchSource(url, 'json')).resolves.toBe('{"data":[]}');
    expect(fetch).toHaveBeenCalledWith(
      url,
      expect.objectContaining({
        redirect: 'manual',
        headers: { Accept: 'application/json', 'Accept-Encoding': 'identity' },
      }),
    );
  });

  it('validates downloaded cover bytes before accepting an image', async () => {
    jest.spyOn(transport, 'fetch').mockResolvedValue(
      new transport.Response('invalid image', {
        headers: { 'Content-Type': 'image/png' },
      }),
    );
    await expect(fetchCover('https://8.8.8.8/cover')).rejects.toThrow(
      'The cover must be a JPEG, PNG, WebP, or GIF image.',
    );
  });

  it('rejects private destinations before calling fetch', async () => {
    const fetch = jest.spyOn(transport, 'fetch');
    await expect(
      fetchSource(new URL('https://127.0.0.1'), 'html'),
    ).rejects.toThrow('public internet address');
    expect(fetch).not.toHaveBeenCalled();
  });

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
