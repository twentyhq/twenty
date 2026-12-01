import { describe, expect, it } from 'vitest';

import {
  COMPANY_METADATA,
  OBJECT_METADATA_ITEMS,
  PERSON_METADATA,
} from '../../../testing/objectMetadataFixtures';
import { buildRecordSelection } from '../buildRecordSelection';

describe('buildRecordSelection', () => {
  it('reads composite fields and related records by name, not system fields', () => {
    const selection = buildRecordSelection({
      objectMetadata: PERSON_METADATA,
      objectMetadataItems: OBJECT_METADATA_ITEMS,
    });

    expect(selection).toContain('name { firstName lastName }');
    expect(selection).toContain('emails { primaryEmail additionalEmails }');
    expect(selection).toContain('company { id name }');
    expect(selection).toContain('guardian { id name { firstName lastName } }');
    expect(selection).not.toContain('position');
  });

  it('reads one-to-many relations as connections and skips unsupported types', () => {
    const selection = buildRecordSelection({
      objectMetadata: COMPANY_METADATA,
      objectMetadataItems: OBJECT_METADATA_ITEMS,
    });

    expect(selection).toContain(
      'people { totalCount edges { node { id name { firstName lastName } } } }',
    );
    expect(selection).not.toContain('attachments');
  });
});
