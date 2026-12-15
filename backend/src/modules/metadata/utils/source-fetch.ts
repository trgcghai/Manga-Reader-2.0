import { BadGatewayException, BadRequestException } from '@nestjs/common';
import { lookup } from 'node:dns/promises';
import { request } from 'node:https';
import { isIP } from 'node:net';
import * as ipaddr from 'ipaddr.js';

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
  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const signal = AbortSignal.timeout(10000);
  try {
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
    // Connect to the validated address and verify the certificate for the source host.
    return await new Promise<string>((resolve, reject) => {
      const req = request(
        {
          hostname: addresses[0].address,
          port: url.port || 443,
          servername: isIP(hostname) ? undefined : hostname,
          path: url.pathname + url.search,
          agent: false,
          signal,
          headers: {
            Host: url.host,
            Accept: type === 'json' ? 'application/json' : 'text/html',
          },
        },
        (res) => {
          if (res.statusCode !== 200) {
            res.destroy();
            reject(
              new BadGatewayException('Source returned HTTP ' + res.statusCode),
            );
            return;
          }
          const chunks: Buffer[] = [];
          let size = 0;
          res.on('error', reject);
          res.on('data', (chunk: Buffer) => {
            size += chunk.length;
            if (size > 2 * 1024 * 1024)
              req.destroy(new Error('Response too large'));
            else chunks.push(chunk);
          });
          res.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
        },
      );
      req.on('error', reject);
      req.end();
    });
  } catch (error) {
    if (
      error instanceof BadRequestException ||
      error instanceof BadGatewayException
    )
      throw error;
    throw new BadGatewayException(
      'Source request failed, timed out, or exceeded the 2 MiB limit.',
    );
  }
}
