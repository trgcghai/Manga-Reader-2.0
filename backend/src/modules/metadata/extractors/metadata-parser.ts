import { BadRequestException, BadGatewayException } from '@nestjs/common';
import { parse } from 'node-html-parser';
import { MangaStatus } from 'src/common/constants/manga.constant';
import type { SourceDto, SourceMapping } from '../dto/metadata-source.dto';

const fields = [
  'title',
  'authors',
  'genres',
  'alternativeTitles',
  'description',
  'status',
  'coverPath',
] as const;
type Candidate = {
  title: string;
  coverPath?: string;
  authors?: string[];
  genres?: string[];
  alternativeTitles?: string[];
  description?: string;
  status?: MangaStatus;
};

export function validateMapping(
  type: SourceDto['type'],
  mapping: SourceMapping,
) {
  if (type === 'html' && !mapping.items?.trim())
    throw new BadRequestException('An item selector is required for HTML');
  const document = parse('<div></div>');
  for (const path of Object.values(mapping) as string[]) {
    if (!path) continue;
    if (type === 'json') {
      if (!/^[\w-]+(?:\.[\w-]+)*$/.test(path))
        throw new BadRequestException('Use dot-separated JSON property names');
    } else {
      try {
        document.querySelectorAll(path);
      } catch {
        throw new BadRequestException('Invalid CSS selector: ' + path);
      }
    }
  }
}

function property(value: unknown, path: string): unknown {
  for (const key of path.split('.')) {
    if (!value || typeof value !== 'object' || !Object.hasOwn(value, key))
      return undefined;
    value = (value as Record<string, unknown>)[key];
  }
  return value;
}
function candidate(
  coverUrlPrefix: string,
  read: (key: (typeof fields)[number]) => unknown,
): Candidate | undefined {
  const result: Partial<Candidate> = {};
  for (const key of fields) {
    const raw = read(key);
    if (key === 'coverPath') {
      if (typeof raw === 'string' && raw.trim())
        result.coverPath = coverUrlPrefix + raw;
      continue;
    }
    const values = [
      ...new Set(
        (Array.isArray(raw) ? raw : [raw])
          .filter((v): v is string => typeof v === 'string')
          .map((v) => v.trim())
          .filter(Boolean),
      ),
    ];
    if (!values.length) continue;
    if (key === 'authors' || key === 'genres' || key === 'alternativeTitles')
      result[key] = values;
    else if (key === 'status') {
      const status = values[0].toLowerCase() as MangaStatus;
      if (Object.values(MangaStatus).includes(status)) result.status = status;
    } else result[key] = values[0];
  }
  if (result.title) return { ...result, title: result.title };
}

export function parseCandidates(
  source: Pick<SourceDto, 'mapping' | 'type' | 'coverUrlPrefix'>,
  body: string,
): Candidate[] {
  const { mapping, coverUrlPrefix = '' } = source;
  try {
    let records: (Candidate | undefined)[];
    if (source.type === 'json') {
      const root: unknown = JSON.parse(body);
      const items = mapping.items ? property(root, mapping.items) : root;
      if (!items || typeof items !== 'object') throw Error();
      records = (Array.isArray(items) ? items : [items]).map((item: unknown) =>
        candidate(coverUrlPrefix, (key) =>
          mapping[key] ? property(item, mapping[key]) : undefined,
        ),
      );
    } else {
      const root = parse(body, {
        blockTextElements: { script: false, style: false },
      });
      records = root.querySelectorAll(mapping.items!).map((item) =>
        candidate(coverUrlPrefix, (key) => {
          const selector = mapping[key];
          if (!selector) return undefined;
          if (key === 'coverPath')
            return item.querySelector(selector)?.getAttribute('src');
          return item.querySelectorAll(selector).map((el) => el.text);
        }),
      );
    }
    const matches = records.filter((item): item is Candidate => !!item);
    if (records.length && !matches.length) throw Error();
    return matches;
  } catch {
    throw new BadGatewayException(
      'Could not read metadata. Check the response type and field mapping.',
    );
  }
}
