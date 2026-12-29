import { getGrantedToolFlags } from '@/ai/permissions/utils/getGrantedToolFlags';
import { getGrantsWithToolFlags } from '@/ai/permissions/utils/getGrantsWithToolFlags';

const TOOL_FLAG_UNIVERSAL_IDENTIFIERS = [
  'send-email-tool',
  'http-request-tool',
  'code-interpreter-tool',
];

describe('getGrantsWithToolFlags', () => {
  it('keeps the settings flags and replaces the tool flags', () => {
    const nextGrants = getGrantsWithToolFlags({
      grants: {
        permissionFlagUniversalIdentifiers: ['workflows', 'send-email-tool'],
      },
      toolFlagUniversalIdentifiers: TOOL_FLAG_UNIVERSAL_IDENTIFIERS,
      grantedToolFlagUniversalIdentifiers: ['http-request-tool'],
    });

    expect(nextGrants.permissionFlagUniversalIdentifiers).toEqual([
      'workflows',
      'http-request-tool',
    ]);
  });

  it('turns all tools access into one flag per remaining tool when a tool is removed', () => {
    const grants = { canAccessAllTools: true };
    const [removedToolFlag, ...remainingToolFlags] = getGrantedToolFlags({
      grants,
      toolFlagUniversalIdentifiers: TOOL_FLAG_UNIVERSAL_IDENTIFIERS,
    });

    const nextGrants = getGrantsWithToolFlags({
      grants,
      toolFlagUniversalIdentifiers: TOOL_FLAG_UNIVERSAL_IDENTIFIERS,
      grantedToolFlagUniversalIdentifiers: remainingToolFlags,
    });
    const grantedToolFlags = getGrantedToolFlags({
      grants: nextGrants,
      toolFlagUniversalIdentifiers: TOOL_FLAG_UNIVERSAL_IDENTIFIERS,
    });

    expect(nextGrants.canAccessAllTools).toBe(false);
    expect(grantedToolFlags).toEqual(remainingToolFlags);
    expect(grantedToolFlags).not.toContain(removedToolFlag);
  });
});
