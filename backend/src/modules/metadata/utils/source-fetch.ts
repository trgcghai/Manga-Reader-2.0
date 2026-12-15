import {
  BadGatewayException,
  BadRequestException,
  FileTypeValidator,
} from '@nestjs/common';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';
import { Agent, fetch } from 'undici';
import * as ipaddr from 'ipaddr.js';

import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_COVER_FILE_SIZE,
} from 'src/common/constants/file.constant';

export function sourceUrl(template: string, query: string) {
  try {
    // Placeholders belong in the path or query, never in the authority.
    if (
      !/^https:\/\/[^/?#{}]+(?:[/?]|$)/i.test(template) ||
      /[\\\s]/.test(template)
    )
      throw Error();
    const url = new URL(
      template.replaceAll('{title}', encodeURIComponent(query)),
    );
    if (url.username || url.password || url.hash) throw Error();
    return url;
  } catch {
    throw new BadRequestException(
      'Enter a public HTTPS URL with {title} in its path or query if needed.',
    );
  }
}

export function publicAddress(address: string) {
  const ip = ipaddr.parse(address);
  return (
    ip.range() === 'unicast' &&
    (ip.kind() === 'ipv4' || ip.match(ipaddr.parse('2000::'), 3))
  );
}

export async function fetchSource(
  url: URL,
  type: 'json' | 'html',
): Promise<string> {
  const bytes = await fetchBytes(
    url,
    type === 'json' ? 'application/json' : 'text/html',
    2 * 1024 * 1024,
  );
  return bytes.toString('utf8');
}

async function fetchBytes(url: URL, accept: string, maxBytes: number) {
  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const signal = AbortSignal.timeout(10000);
  let dispatcher: Agent | undefined;
  try {
    const [target] = await resolveSourceAddresses(hostname, signal);
    dispatcher = new Agent({
      connect: {
        autoSelectFamily: false,
        lookup: (_hostname, _options, callback) =>
          callback(null, target.address, isIP(target.address)),
      },
    });
    const response = await fetch(url, {
      dispatcher,
      signal,
      redirect: 'manual',
      headers: {
        Accept: accept,
        'Accept-Encoding': 'identity',
      },
    });
    if (response.status !== 200)
      throw new BadGatewayException('Source returned HTTP ' + response.status);

    const chunks: Uint8Array[] = [];
    let size = 0;
    if (response.body) {
      for await (const chunk of response.body as AsyncIterable<Uint8Array>) {
        size += chunk.length;
        if (size > maxBytes)
          throw new BadGatewayException(
            'Source response exceeds the size limit.',
          );
        chunks.push(chunk);
      }
    }
    return Buffer.concat(chunks);
  } catch (error) {
    if (
      error instanceof BadRequestException ||
      error instanceof BadGatewayException
    )
      throw error;
    throw new BadGatewayException(
      `Source request failed, timed out, or exceeded the ${maxBytes / (1024 * 1024)} MiB limit.`,
    );
  } finally {
    await dispatcher?.destroy();
  }
}

export async function fetchCover(address: string) {
  let url: URL;
  try {
    url = new URL(address);
  } catch {
    throw new BadRequestException(
      'The cover needs a full HTTPS URL. Check the cover URL prefix.',
    );
  }
  if (url.protocol !== 'https:' || url.username || url.password)
    throw new BadRequestException(
      'Use a public HTTPS URL for the cover image.',
    );
  const buffer = await fetchBytes(
    url,
    ALLOWED_IMAGE_MIME_TYPES.join(', '),
    MAX_COVER_FILE_SIZE,
  );
  const file = { buffer, size: buffer.length, mimetype: '' };
  const validator = new FileTypeValidator({
    fileType: new RegExp('^(' + ALLOWED_IMAGE_MIME_TYPES.join('|') + ')$'),
    overrideMimeType: true,
  });
  if (!(await validator.isValid(file)))
    throw new BadGatewayException(
      'The cover must be a JPEG, PNG, WebP, or GIF image.',
    );
  return { buffer, mimetype: file.mimetype };
}

async function resolveSourceAddresses(hostname: string, signal: AbortSignal) {
  const addresses = isIP(hostname)
    ? [{ address: hostname }]
    : await Promise.race([
        lookup(hostname, { all: true }),
        new Promise<never>((_, reject) =>
          signal.addEventListener('abort', () => reject(Error('timeout')), {
            once: true,
          }),
        ),
      ]);
  if (
    !addresses.length ||
    addresses.some(({ address }) => !publicAddress(address))
  )
    throw new BadRequestException(
      'The source must resolve to a public internet address.',
    );
  return addresses;
}
