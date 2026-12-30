import { findDispatchableConversationTriggers } from 'src/engine/metadata-modules/ai/ai-conversation-trigger/utils/find-dispatchable-conversation-triggers.util';
import { type FlatTrigger } from 'src/engine/metadata-modules/flat-trigger/types/flat-trigger.type';

const TRIGGER_UNIVERSAL_IDENTIFIER = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

const buildFlatTrigger = (
  overrides: Partial<FlatTrigger> = {},
): FlatTrigger => ({
  id: 'trigger-id',
  universalIdentifier: TRIGGER_UNIVERSAL_IDENTIFIER,
  workspaceId: 'workspace-id',
  applicationId: 'application-id',
  applicationUniversalIdentifier: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  type: 'ONCE',
  settings: { at: '2026-12-01T09:00:00.000Z' },
  universalSettings: { at: '2026-12-01T09:00:00.000Z' },
  isActive: true,
  logicFunctionId: null,
  logicFunctionUniversalIdentifier: null,
  agentId: null,
  agentUniversalIdentifier: null,
  workflowId: null,
  workflowUniversalIdentifier: null,
  inboxThreadId: 'inbox-thread-id',
  targetSettings: { instructions: 'Check on Acme', applicationId: null },
  expiresAt: null,
  isPrivate: false,
  createdByUserWorkspaceId: 'user-workspace-id',
  createdAt: '2026-11-30T10:00:00.000Z',
  updatedAt: '2026-11-30T10:00:00.000Z',
  ...overrides,
});

const findTriggers = ({
  flatTrigger = buildFlatTrigger(),
  suspendedUserWorkspaceIds = [],
}: {
  flatTrigger?: FlatTrigger;
  suspendedUserWorkspaceIds?: string[];
}) =>
  findDispatchableConversationTriggers({
    flatTriggerMaps: {
      byUniversalIdentifier: { [flatTrigger.universalIdentifier]: flatTrigger },
    },
    flatWorkspaceMemberMaps: { suspendedUserWorkspaceIds },
  });

describe('findDispatchableConversationTriggers', () => {
  it('should target the conversation as the member who created the trigger', () => {
    expect(findTriggers({})).toEqual([
      {
        universalIdentifier: TRIGGER_UNIVERSAL_IDENTIFIER,
        applicationId: 'application-id',
        target: {
          type: 'CONVERSATION',
          inboxThreadId: 'inbox-thread-id',
          userWorkspaceId: 'user-workspace-id',
          memberApplicationId: null,
        },
        type: 'ONCE',
        settings: { at: '2026-12-01T09:00:00.000Z' },
      },
    ]);
  });

  it('should leave out the triggers of a suspended member', () => {
    expect(
      findTriggers({ suspendedUserWorkspaceIds: ['user-workspace-id'] }),
    ).toEqual([]);
  });

  it.each([
    { inboxThreadId: null },
    { createdByUserWorkspaceId: null },
    { isActive: false },
  ])('should leave out a trigger with %o', (overrides) => {
    expect(findTriggers({ flatTrigger: buildFlatTrigger(overrides) })).toEqual(
      [],
    );
  });
});
