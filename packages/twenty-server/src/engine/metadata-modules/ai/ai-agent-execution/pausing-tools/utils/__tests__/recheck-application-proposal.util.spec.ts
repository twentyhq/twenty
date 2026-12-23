import { type ProposedToolCall } from 'twenty-shared/ai';

import { recheckApplicationProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/recheck-application-proposal.util';

const UNIVERSAL_IDENTIFIER = '7a3f1c2e-0b5d-4e8a-9c61-2f4d8b9e1a07';

// A listing as the tools returned it before operation amounts existed
const APPLICATION_SUMMARY = {
  universalIdentifier: UNIVERSAL_IDENTIFIER,
  name: 'Slack',
  isReviewedByTwenty: true,
  hasMcpServers: false,
  objects: [],
  requestedCapabilities: [],
  requestedIframeMediaPermissions: [],
  billsCredits: false,
  billingPrices: [],
  variablesToConfigure: [],
};

const STORED_INSTALL_PROPOSAL: ProposedToolCall = {
  toolName: 'install_application',
  toolLabel: 'install_application',
  summary: 'Install Slack',
  arguments: { universalIdentifier: UNIVERSAL_IDENTIFIER },
  template: 'application',
  application: { ...APPLICATION_SUMMARY, action: 'install' },
};

const recheckAgainstListing = (listing: Record<string, unknown>) =>
  recheckApplicationProposal({
    proposal: STORED_INSTALL_PROPOSAL,
    executeTool: jest.fn().mockResolvedValue({
      success: true,
      message: '',
      result: { listings: [{ ...listing, isInstalled: false }] },
    }),
  });

describe('recheckApplicationProposal', () => {
  it('should keep an approval stored before operation amounts existed while the application declares none', async () => {
    expect(await recheckAgainstListing(APPLICATION_SUMMARY)).toEqual({
      status: 'unchanged',
    });
  });

  it('should ask for a new approval once the application bills an operation', async () => {
    expect(
      await recheckAgainstListing({
        ...APPLICATION_SUMMARY,
        billsCredits: true,
        billingOperationAmounts: [
          { label: 'Person enrichment', creditsPerUnitMicro: 50000 },
        ],
      }),
    ).toEqual({ status: 'changed' });
  });
});
