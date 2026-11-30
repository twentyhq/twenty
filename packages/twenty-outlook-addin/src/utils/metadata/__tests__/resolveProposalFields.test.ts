import { describe, expect, it, vi } from 'vitest';

import {
  COMPANY_METADATA,
  OBJECT_METADATA_ITEMS,
  WORKSPACE_MEMBER_METADATA,
} from '../../../testing/objectMetadataFixtures';
import { getProposalFields } from '../../agent-chat/getProposalFields';
import { buildLabelSelection } from '../buildLabelSelection';
import { resolveProposalFields } from '../resolveProposalFields';

const proposalArguments = {
  objectName: 'person',
  records: [
    {
      jobTitle: 'CTO',
      tier: 'TIER_1',
      companyId: 'd4759253-de06-415b-bca6-ede94a586804',
      guardianId: '4cf4caea-8ff5-4969-bfa7-e6ae8ea662de',
    },
  ],
};

describe('resolveProposalFields', () => {
  it('shows related records by name, with the workspace labels', async () => {
    const fetchRecordLabel = vi.fn(async ({ objectMetadata }) =>
      objectMetadata.nameSingular === 'company' ? 'Twenty' : 'Marie Stoppa',
    );

    const fields = await resolveProposalFields({
      fields: getProposalFields(proposalArguments),
      objectName: 'person',
      objectMetadataItems: OBJECT_METADATA_ITEMS,
      fetchRecordLabel,
    });

    expect(fields.map(({ label, value }) => [label, value])).toEqual([
      ['Job Title', 'CTO'],
      ['Tier', 'Tier 1'],
      ['Company', 'Twenty'],
      ['Guardian', 'Marie Stoppa'],
    ]);
  });

  it('keeps the id when the related record cannot be read', async () => {
    const fields = await resolveProposalFields({
      fields: getProposalFields(proposalArguments),
      objectName: 'person',
      objectMetadataItems: OBJECT_METADATA_ITEMS,
      fetchRecordLabel: async () => {
        throw new Error('Forbidden');
      },
    });

    expect(fields.find(({ name }) => name === 'companyId')).toMatchObject({
      label: 'Company',
      value: 'd4759253-de06-415b-bca6-ede94a586804',
    });
  });
});

describe('buildLabelSelection', () => {
  it('reads full names through their sub-fields', () => {
    expect(buildLabelSelection(WORKSPACE_MEMBER_METADATA)).toBe(
      'name { firstName lastName }',
    );
    expect(buildLabelSelection(COMPANY_METADATA)).toBe('name');
  });
});
