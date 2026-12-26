import { getCoreAgentEnabledToolFlags } from '@/object-core/agents/utils/getCoreAgentEnabledToolFlags';
import { getRoleWithCoreAgentToolFlags } from '@/object-core/agents/utils/getRoleWithCoreAgentToolFlags';
import { DEFAULT_SETTINGS_DRAFT_ROLE } from '@/settings/roles/constants/DefaultSettingsDraftRole';

const TOOL_FLAG_UNIVERSAL_IDENTIFIERS = [
  'send-email-tool',
  'http-request-tool',
  'code-interpreter-tool',
];

describe('getRoleWithCoreAgentToolFlags', () => {
  it('keeps the role settings flags and replaces its tool flags', () => {
    const role = {
      ...DEFAULT_SETTINGS_DRAFT_ROLE,
      id: 'role-id',
      permissionFlags: [
        {
          id: 'flag-1',
          roleId: 'role-id',
          permissionFlagUniversalIdentifier: 'workflows',
        },
        {
          id: 'flag-2',
          roleId: 'role-id',
          permissionFlagUniversalIdentifier: 'send-email-tool',
        },
      ],
    };

    const nextRole = getRoleWithCoreAgentToolFlags({
      role,
      toolFlagUniversalIdentifiers: TOOL_FLAG_UNIVERSAL_IDENTIFIERS,
      enabledToolFlagUniversalIdentifiers: ['http-request-tool'],
    });

    expect(
      nextRole.permissionFlags?.map(
        ({ permissionFlagUniversalIdentifier }) =>
          permissionFlagUniversalIdentifier,
      ),
    ).toEqual(['workflows', 'http-request-tool']);
  });

  it('turns all tools access into one flag per remaining tool when a tool is removed', () => {
    const role = { ...DEFAULT_SETTINGS_DRAFT_ROLE, canAccessAllTools: true };
    const [removedToolFlag, ...remainingToolFlags] =
      getCoreAgentEnabledToolFlags({
        role,
        toolFlagUniversalIdentifiers: TOOL_FLAG_UNIVERSAL_IDENTIFIERS,
      });

    const nextRole = getRoleWithCoreAgentToolFlags({
      role,
      toolFlagUniversalIdentifiers: TOOL_FLAG_UNIVERSAL_IDENTIFIERS,
      enabledToolFlagUniversalIdentifiers: remainingToolFlags,
    });
    const enabledToolFlags = getCoreAgentEnabledToolFlags({
      role: nextRole,
      toolFlagUniversalIdentifiers: TOOL_FLAG_UNIVERSAL_IDENTIFIERS,
    });

    expect(nextRole.canAccessAllTools).toBe(false);
    expect(enabledToolFlags).toEqual(remainingToolFlags);
    expect(enabledToolFlags).not.toContain(removedToolFlag);
  });
});
