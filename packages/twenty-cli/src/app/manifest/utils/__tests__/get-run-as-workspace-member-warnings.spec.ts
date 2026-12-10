import { describe, expect, it } from 'vitest';

import { SystemPermissionFlag } from 'twenty-shared/constants';

import { getRunAsWorkspaceMemberWarnings } from '@/app/manifest/utils/get-run-as-workspace-member-warnings';

const ROLE_UNIVERSAL_IDENTIFIER = '0f6b1b6e-3f5c-4a39-9a2b-1d1e6c3f2a10';

const buildManifest = ({
  hasConnectionEvent,
  permissionFlagUniversalIdentifiers,
}: {
  hasConnectionEvent: boolean;
  permissionFlagUniversalIdentifiers?: string[];
}): Parameters<typeof getRunAsWorkspaceMemberWarnings>[0] => ({
  application: { defaultRoleUniversalIdentifier: ROLE_UNIVERSAL_IDENTIFIER },
  roles: [
    {
      universalIdentifier: ROLE_UNIVERSAL_IDENTIFIER,
      permissionFlagUniversalIdentifiers,
    },
  ],
  events: [
    {
      name: 'messageReceived',
      schema: {
        type: 'object',
        properties: {
          connectedAccountId: hasConnectionEvent
            ? { type: 'string', format: 'connection' }
            : { type: 'string' },
        },
      },
    },
  ],
});

describe('getRunAsWorkspaceMemberWarnings', () => {
  it('should warn when a connection event has no RUN_AS_WORKSPACE_MEMBER grant', () => {
    expect(
      getRunAsWorkspaceMemberWarnings(
        buildManifest({ hasConnectionEvent: true }),
      ),
    ).toEqual([expect.stringContaining('event "messageReceived"')]);
  });

  it('should warn when a workflow step takes a connection input', () => {
    expect(
      getRunAsWorkspaceMemberWarnings({
        ...buildManifest({ hasConnectionEvent: false }),
        logicFunctions: [
          {
            name: 'send-message',
            universalIdentifier: '6c1d0e1f-6a3e-4b8e-9a51-2f1f8f6c3b21',
            workflowActionTriggerSettings: {
              inputSchema: [
                {
                  type: 'object',
                  properties: {
                    sender: { type: 'string', format: 'connection' },
                  },
                },
              ],
            },
          },
        ],
      }),
    ).toEqual([expect.stringContaining('workflow step "send-message"')]);
  });

  it('should not warn once the application role grants the flag', () => {
    expect(
      getRunAsWorkspaceMemberWarnings(
        buildManifest({
          hasConnectionEvent: true,
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.RUN_AS_WORKSPACE_MEMBER,
          ],
        }),
      ),
    ).toEqual([]);
  });

  it('should not warn without a connection event', () => {
    expect(
      getRunAsWorkspaceMemberWarnings(
        buildManifest({ hasConnectionEvent: false }),
      ),
    ).toEqual([]);
  });
});
