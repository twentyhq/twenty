import { getCoreAgentInitialFormValues } from '@/object-core/agents/utils/getCoreAgentInitialFormValues';

const agent = {
  __typename: 'Agent' as const,
  id: 'agent-id',
  universalIdentifier: 'agent-universal-identifier',
  name: 'salesAssistant',
  label: 'Sales assistant',
  description: 'Qualifies leads',
  icon: 'IconRobot',
  avatarColor: 'pink',
  avatarShape: 'pill',
  avatarFace: 'curious',
  prompt: 'You qualify leads.',
  modelId: 'anthropic/claude-sonnet-5',
  responseFormat: { type: 'json', schema: {} },
  roleId: 'role-id',
  isSystem: false,
  isActive: true,
  isPrivate: false,
  callerPermissions: {
    __typename: 'AgentCallerPermissions' as const,
    canUpdate: true,
    canDelete: true,
    canRun: true,
    canShare: true,
  },
  modelConfiguration: { webSearch: { enabled: true } },
  humanReview: {
    reviewer: { type: 'WORKSPACE_MEMBER', workspaceMemberId: 'member-id' },
  },
  applicationId: 'application-id',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('getCoreAgentInitialFormValues', () => {
  it('maps a loaded agent onto the form fields', () => {
    expect(getCoreAgentInitialFormValues(agent)).toEqual({
      name: 'salesAssistant',
      label: 'Sales assistant',
      description: 'Qualifies leads',
      icon: 'IconRobot',
      avatarColor: 'pink',
      avatarShape: 'pill',
      avatarFace: 'curious',
      modelId: 'anthropic/claude-sonnet-5',
      prompt: 'You qualify leads.',
      modelConfiguration: { webSearch: { enabled: true } },
      humanReview: {
        reviewer: { type: 'WORKSPACE_MEMBER', workspaceMemberId: 'member-id' },
      },
    });
  });

  it('falls back to the default icon and an empty configuration when the agent has none', () => {
    const formValues = getCoreAgentInitialFormValues({
      ...agent,
      icon: null,
      modelConfiguration: null,
    });

    expect(formValues.icon).toBe('IconLego');
    expect(formValues.modelConfiguration).toEqual({});
  });
});
