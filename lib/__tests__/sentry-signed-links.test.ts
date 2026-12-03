import { describe, expect, it } from 'vitest';

import {
  withoutSignedQueries,
  withoutSignedQuery,
} from '../sentry-signed-links';

const FILE =
  'https://media-bucket.s3.amazonaws.com/artifacts/binary/report.pdf';

describe('withoutSignedQuery', () => {
  it.each([
    [
      'a storage link',
      `${FILE}?X-Amz-Date=20261125T101500Z&X-Amz-Signature=abc`,
    ],
    ['a storage link in lower case', `${FILE}?x-amz-signature=abc`],
    [
      'a storage link with a session token',
      `${FILE}?a=1&X-Amz-Security-Token=t`,
    ],
    [
      'an older storage link',
      `${FILE}?AWSAccessKeyId=AKIA&Signature=abc&Expires=1`,
    ],
    ['a link signed by another store', `${FILE}?X-Goog-Signature=abc`],
    ["the DM's own link", `${FILE}?sig=1795000000%3AaBcD`],
    ['a signed link with a fragment', `${FILE}?sig=1795000000%3AaBcD#page=2`],
  ])('drops the whole query of %s', (_name, link) => {
    expect(withoutSignedQuery(link)).toBe(FILE);
  });

  it('empties a signed query that comes without its address', () => {
    expect(withoutSignedQuery('?sig=1795000000%3AaBcD')).toBe('');
    expect(withoutSignedQuery('a=1&X-Amz-Signature=abc')).toBe('');
  });

  it('leaves an address that is not signed exactly as it is', () => {
    for (const url of [
      'https://api.example.com/api/sessions/?page=2&page_size=10',
      'https://api.example.com/api/search/?q=design&signed=true',
      '/platform/acme/agent-1#top',
      FILE,
      '',
    ]) {
      expect(withoutSignedQuery(url)).toBe(url);
    }
  });
});

describe('withoutSignedQueries', () => {
  it('cleans the named fields in a copy and keeps the rest', () => {
    const record = { url: `${FILE}?sig=1%3Ax`, method: 'GET', status: 200 };

    expect(withoutSignedQueries(record, ['url', 'from'])).toEqual({
      url: FILE,
      method: 'GET',
      status: 200,
    });
    expect(record.url).toBe(`${FILE}?sig=1%3Ax`);
  });

  it('returns the same object when there is nothing to clean', () => {
    const record = {
      url: 'https://api.example.com/?page=2',
      other: `${FILE}?sig=1`,
    };

    expect(withoutSignedQueries(record, ['url'])).toBe(record);
    expect(withoutSignedQueries({ url: 42 }, ['url'])).toEqual({ url: 42 });
  });
});
