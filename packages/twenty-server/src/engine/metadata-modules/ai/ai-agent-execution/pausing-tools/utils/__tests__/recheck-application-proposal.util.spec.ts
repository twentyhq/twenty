import { type ProposedToolCall } from 'twenty-shared/ai';

import { recheckApplicationProposal } from 'src/engine/metadata-modules/ai/ai-agent-execution/pausing-tools/utils/recheck-application-proposal.util';

const UNIVERSAL_IDENTIFIER = '7a3f1c2e-0b5d-4e8a-9c61-2f4d8b9e1a07';

const PENDING_PERMISSIONS = {
  recordsPermissions: {
    canReadAllRecords: false,
    canCreateAllRecords: false,
    canUpdateAllRecords: false,
    canSoftDeleteAllRecords: false,
    canDestroyAllRecords: false,
    objects: [],
  },
  canUpdateAllSettings: false,
  canAccessAllTools: true,
  canAccessAllAgentChatChannels: false,
  permissionFlagUniversalIdentifiers: [],
};

const INSTALLED_APPLICATION = {
  id: 'app-id',
  universalIdentifier: UNIVERSAL_IDENTIFIER,
  name: 'Slack',
  version: '2.0.0',
  isReviewedByTwenty: true,
  hasMcpServers: false,
  objects: [],
  requestedCapabilities: [],
  requestedIframeMediaPermissions: [],
  billsCredits: false,
  billingPrices: [],
  variablesToConfigure: [],
  canBeUninstalled: true,
  isConfigured: true,
  variables: [],
  pendingPermissions: PENDING_PERMISSIONS,
};

const APPROVE_PERMISSIONS_PROPOSAL: ProposedToolCall = {
  toolName: 'approve_application_permissions',
  toolLabel: 'Approve Application Permissions',
  summary: 'Approve the permissions Slack 2.0.0 asks for',
  arguments: { universalIdentifier: UNIVERSAL_IDENTIFIER, version: '2.0.0' },
  template: 'application',
  application: {
    ...INSTALLED_APPLICATION,
    action: 'approvePermissions',
    role: PENDING_PERMISSIONS,
    variablesToConfigure: [
      { key: 'API_KEY', label: 'API key', isSecret: true, isRequired: true },
    ],
  },
};

const recheckAgainst = (installedApplication: Record<string, unknown>) =>
  recheckApplicationProposal({
    proposal: APPROVE_PERMISSIONS_PROPOSAL,
    executeTool: jest.fn().mockResolvedValue({
      success: true,
      message: '',
      result: { applications: [installedApplication] },
    }),
  });

describe('recheckApplicationProposal', () => {
  it('keeps a permissions approval valid when only other app details changed', async () => {
    expect(
      await recheckAgainst({
        ...INSTALLED_APPLICATION,
        description: 'A new description',
      }),
    ).toEqual({ status: 'unchanged' });
  });

  it('refuses a permissions approval once the pending request changed', async () => {
    expect(
      await recheckAgainst({
        ...INSTALLED_APPLICATION,
        pendingPermissions: {
          ...PENDING_PERMISSIONS,
          canUpdateAllSettings: true,
        },
      }),
    ).toEqual({ status: 'changed' });
  });

  it('refuses a permissions approval once the app was upgraded', async () => {
    expect(
      await recheckAgainst({ ...INSTALLED_APPLICATION, version: '3.0.0' }),
    ).toMatchObject({ status: 'unreadable' });
  });
});
