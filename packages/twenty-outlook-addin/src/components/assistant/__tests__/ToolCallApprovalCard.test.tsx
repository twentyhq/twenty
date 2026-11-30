import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type ProposeToolCallToolResult } from 'twenty-shared/ai';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OBJECT_METADATA_ITEMS } from '../../../testing/objectMetadataFixtures';
import { ToolCallApprovalCard } from '../ToolCallApprovalCard';

const api = vi.hoisted(() => ({
  fetchObjectMetadata: vi.fn(),
  fetchProposalTargetRecords: vi.fn(),
}));

vi.mock('../../../utils/metadata/fetchObjectMetadata', () => ({
  fetchObjectMetadata: api.fetchObjectMetadata,
}));
vi.mock('../../../utils/metadata/fetchProposalTargetRecords', () => ({
  fetchProposalTargetRecords: api.fetchProposalTargetRecords,
}));

const deleteProposal: ProposeToolCallToolResult = {
  status: 'pending',
  proposal: {
    toolName: 'delete_records',
    toolLabel: 'Delete records',
    summary: 'Delete the duplicate contacts',
    arguments: {
      objectName: 'person',
      filter: { jobTitle: { eq: 'Duplicate' } },
    },
    template: 'recordDelete',
  },
};

describe('ToolCallApprovalCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.fetchObjectMetadata.mockResolvedValue(OBJECT_METADATA_ITEMS);
    api.fetchProposalTargetRecords.mockResolvedValue({
      labels: ['Grace Hopper', 'Ada Lovelace'],
      totalCount: 3,
    });
  });

  it('names the records a delete would remove before it is approved', async () => {
    const onApprove = vi.fn();

    render(
      <ToolCallApprovalCard
        result={deleteProposal}
        isAnswerDisabled={false}
        onApprove={onApprove}
        onReject={vi.fn()}
      />,
    );

    expect(
      await screen.findByText('Grace Hopper, Ada Lovelace and 1 more'),
    ).toBeVisible();
    expect(api.fetchProposalTargetRecords).toHaveBeenCalledTimes(1);
    expect(api.fetchProposalTargetRecords).toHaveBeenCalledWith(
      expect.objectContaining({
        target: { type: 'filter', filter: { jobTitle: { eq: 'Duplicate' } } },
      }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Approve' }));

    expect(onApprove).toHaveBeenCalledTimes(1);
  });
});
