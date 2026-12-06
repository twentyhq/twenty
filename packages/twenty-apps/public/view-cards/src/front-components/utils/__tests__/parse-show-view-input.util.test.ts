import { describe, expect, it } from 'vitest';

import { parseShowViewInput } from 'src/front-components/utils/parse-show-view-input.util';

describe('parseShowViewInput', () => {
  it('reads the view id of a tool call', () => {
    expect(parseShowViewInput({ viewId: 'view-id', extra: true })).toEqual({
      viewId: 'view-id',
    });
  });

  it('ignores input still streaming or malformed', () => {
    expect(parseShowViewInput(undefined)).toBeUndefined();
    expect(parseShowViewInput({})).toBeUndefined();
    expect(parseShowViewInput({ viewId: 42 })).toBeUndefined();
    expect(parseShowViewInput(['view-id'])).toBeUndefined();
  });
});
