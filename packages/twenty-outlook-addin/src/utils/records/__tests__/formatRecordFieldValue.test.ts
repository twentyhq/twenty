import { describe, expect, it } from 'vitest';

import { FieldMetadataType } from 'twenty-shared/types';
import { fieldMetadata } from '../../../testing/objectMetadataFixtures';
import { formatRecordFieldValue } from '../formatRecordFieldValue';

describe('formatRecordFieldValue', () => {
  it('shows a date-only field as its calendar day in any time zone', () => {
    const value = formatRecordFieldValue({
      field: fieldMetadata({ name: 'birthday', type: FieldMetadataType.DATE }),
      rawValue: '2026-11-30',
    });

    expect(value).toBe(
      new Date(Date.UTC(2026, 10, 30)).toLocaleDateString('en', {
        timeZone: 'UTC',
      }),
    );
    expect(value).toContain('30');
  });
});
