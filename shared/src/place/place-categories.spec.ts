import { nextExtraCategoryIds, type ExtraCategoryChange } from './place-categories';

import { describe, expect, it } from 'vitest';

type Row = [string, number[], number | null, ExtraCategoryChange | undefined, number[]];

describe('nextExtraCategoryIds', () => {
  const rows: Row[] = [
    ['no extras and no main category stay empty', [], null, undefined, []],
    ['the main category is never an extra', [7], 7, undefined, []],
    ['extras come back sorted ascending', [7, 3], null, undefined, [3, 7]],
    [
      'replace swaps the set and dedupes it, without the main category',
      [3, 7],
      1,
      { mode: 'replace', ids: [9, 9, 1] },
      [9],
    ],
    ['add unions the ids into the set', [3], 1, { mode: 'add', ids: [7, 3] }, [3, 7]],
    ['remove subtracts the ids, an unknown one is ignored', [3, 7], 1, { mode: 'remove', ids: [7, 8] }, [3]],
    ['add never lets the main category in', [3], 7, { mode: 'add', ids: [7] }, [3]],
  ];

  it.each(rows)('SHARED-PLACECAT-001: %s', (_name, current, main, change, expected) => {
    expect(nextExtraCategoryIds(current, main, change)).toEqual(expected);
  });
});
