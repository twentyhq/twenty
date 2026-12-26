import { describe, expect, it } from 'vitest';

import { validateAgentRolesWithinApplicationRole } from '@/app/manifest/utils/validate-agent-roles-within-application-role';
import {
  type AgentManifest,
  type LegacyCompliantRoleManifest,
} from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';

const APPLICATION_UNIVERSAL_IDENTIFIER = 'application';
const APPLICATION_ROLE_UNIVERSAL_IDENTIFIER = 'application-role';
const AGENT_ROLE_UNIVERSAL_IDENTIFIER = 'agent-role';
const CUSTOM_OBJECT_UNIVERSAL_IDENTIFIER = 'custom-object';
const PERSON_UNIVERSAL_IDENTIFIER = STANDARD_OBJECTS.person.universalIdentifier;

const buildRole = (
  overrides: Partial<LegacyCompliantRoleManifest> = {},
): LegacyCompliantRoleManifest => ({
  universalIdentifier: AGENT_ROLE_UNIVERSAL_IDENTIFIER,
  label: 'Agent role',
  ...overrides,
});

const applicationRole = buildRole({
  universalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
  label: 'Application role',
  objectPermissions: [
    {
      objectUniversalIdentifier: PERSON_UNIVERSAL_IDENTIFIER,
      canReadObjectRecords: true,
    },
  ],
  permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
});

const buildAgent = (overrides: Partial<AgentManifest> = {}): AgentManifest => ({
  universalIdentifier: 'agent',
  name: 'assistant',
  label: 'Assistant',
  prompt: 'Help.',
  roleUniversalIdentifier: AGENT_ROLE_UNIVERSAL_IDENTIFIER,
  ...overrides,
});

const OTHER_APPLICATION_UNIVERSAL_IDENTIFIER = 'other-application';
const CUSTOM_FLAG_UNIVERSAL_IDENTIFIER = 'custom-flag';
const CUSTOM_FLAG = {
  universalIdentifier: CUSTOM_FLAG_UNIVERSAL_IDENTIFIER,
  key: 'CUSTOM_FLAG',
};

const customObject = {
  universalIdentifier: CUSTOM_OBJECT_UNIVERSAL_IDENTIFIER,
  nameSingular: 'ticket',
};

describe('validateAgentRolesWithinApplicationRole', () => {
  it('accepts an agent role the application role covers', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [buildAgent()],
      roles: [
        applicationRole,
        buildRole({
          objectPermissions: [
            {
              objectUniversalIdentifier: PERSON_UNIVERSAL_IDENTIFIER,
              canReadObjectRecords: true,
            },
          ],
          permissionFlagUniversalIdentifiers: [SystemPermissionFlag.AI],
        }),
      ],
      objects: [],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([]);
  });

  it('ignores agents without a role and agents on the application role', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [
        buildAgent({ roleUniversalIdentifier: undefined }),
        buildAgent({
          roleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
        }),
      ],
      roles: [applicationRole],
      objects: [],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([]);
  });

  it('reports every grant an agent role has beyond the application role', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [buildAgent(), buildAgent({ name: 'second-assistant' })],
      roles: [
        applicationRole,
        buildRole({
          objectPermissions: [
            {
              objectUniversalIdentifier: PERSON_UNIVERSAL_IDENTIFIER,
              canReadObjectRecords: true,
              canUpdateObjectRecords: true,
            },
            {
              objectUniversalIdentifier: CUSTOM_OBJECT_UNIVERSAL_IDENTIFIER,
              canReadObjectRecords: true,
            },
          ],
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.AI,
            SystemPermissionFlag.WORKFLOWS,
          ],
        }),
      ],
      objects: [customObject],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([
      'Role "Agent role" used by agent "assistant", "second-assistant" grants more than the application role "Application role": permission flag WORKFLOWS, create person records, update person records, read ticket records. The application role must cover every permission an agent role grants.',
    ]);
  });

  it('names system flags as the app SDK does', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [buildAgent()],
      roles: [
        applicationRole,
        buildRole({
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.CONNECTED_ACCOUNTS,
          ],
        }),
      ],
      objects: [],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
      systemPermissionFlag: {
        USER_APPS: SystemPermissionFlag.CONNECTED_ACCOUNTS,
        ...SystemPermissionFlag,
      },
    });

    expect(errors).toEqual([
      'Role "Agent role" used by agent "assistant" grants more than the application role "Application role": permission flag USER_APPS. The application role must cover every permission an agent role grants.',
    ]);
  });

  it('reports a flag of the application that the role-wide switches do not cover, like the server does', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [buildAgent()],
      roles: [
        buildRole({
          universalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
          label: 'Application role',
          canAccessAllTools: true,
          canUpdateAllSettings: true,
        }),
        buildRole({
          permissionFlagUniversalIdentifiers: [
            CUSTOM_FLAG_UNIVERSAL_IDENTIFIER,
          ],
        }),
      ],
      objects: [],
      permissionFlags: [CUSTOM_FLAG],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([
      'Role "Agent role" used by agent "assistant" grants more than the application role "Application role": permission flag CUSTOM_FLAG. The application role must cover every permission an agent role grants.',
    ]);
  });

  it.each([
    {
      title: 'every flag of the application',
      applicationRoleOverrides: {
        applicationPermissions: [
          {
            applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
            canAccessApplication: true,
            canAccessAllPermissionFlags: true,
          },
        ],
      },
    },
    {
      title: 'access to all applications',
      applicationRoleOverrides: { canAccessAllApplications: true },
    },
  ])(
    'accepts a flag of the application covered by $title',
    ({ applicationRoleOverrides }) => {
      const errors = validateAgentRolesWithinApplicationRole({
        applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
        agents: [buildAgent()],
        roles: [
          buildRole({
            universalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
            label: 'Application role',
            ...applicationRoleOverrides,
          }),
          buildRole({
            permissionFlagUniversalIdentifiers: [
              CUSTOM_FLAG_UNIVERSAL_IDENTIFIER,
            ],
          }),
        ],
        objects: [],
        permissionFlags: [CUSTOM_FLAG],
        defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
      });

      expect(errors).toEqual([]);
    },
  );

  it('covers a Twenty tool flag with access to all tools only', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [buildAgent()],
      roles: [
        buildRole({
          universalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
          label: 'Application role',
          canAccessAllTools: true,
        }),
        buildRole({
          permissionFlagUniversalIdentifiers: [
            SystemPermissionFlag.AI,
            SystemPermissionFlag.WORKFLOWS,
          ],
        }),
      ],
      objects: [],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([
      'Role "Agent role" used by agent "assistant" grants more than the application role "Application role": permission flag WORKFLOWS. The application role must cover every permission an agent role grants.',
    ]);
  });

  it('reports application and inbox access the application role does not give', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [buildAgent()],
      roles: [
        buildRole({
          universalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
          label: 'Application role',
          applicationPermissions: [
            {
              applicationUniversalIdentifier:
                OTHER_APPLICATION_UNIVERSAL_IDENTIFIER,
              canAccessApplication: true,
              canAccessAllPermissionFlags: false,
            },
          ],
        }),
        buildRole({
          canAccessAllApplications: true,
          canAccessAllInboxChannels: true,
          applicationPermissions: [
            {
              applicationUniversalIdentifier:
                OTHER_APPLICATION_UNIVERSAL_IDENTIFIER,
              canAccessApplication: true,
              canAccessAllPermissionFlags: true,
            },
          ],
        }),
      ],
      objects: [],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([
      `Role "Agent role" used by agent "assistant" grants more than the application role "Application role": access all applications, access all inbox channels, every permission flag of application ${OTHER_APPLICATION_UNIVERSAL_IDENTIFIER}. The application role must cover every permission an agent role grants.`,
    ]);
  });

  it('reports an agent role that is not defined by the application', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [buildAgent({ roleUniversalIdentifier: 'missing-role' })],
      roles: [applicationRole],
      objects: [],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([
      'Agent "assistant" references role "missing-role", which is not defined by this application.',
    ]);
  });

  it('accepts an external application role without a local definition', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [
        buildAgent({ roleUniversalIdentifier: undefined }),
        buildAgent({
          roleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
        }),
      ],
      roles: [],
      objects: [],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([]);
  });

  it('still checks agent role references with an external application role', () => {
    const errors = validateAgentRolesWithinApplicationRole({
      applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
      agents: [
        buildAgent(),
        buildAgent({
          name: 'lost-assistant',
          roleUniversalIdentifier: 'missing-role',
        }),
      ],
      roles: [buildRole({ canReadAllObjectRecords: true })],
      objects: [],
      permissionFlags: [],
      defaultRoleUniversalIdentifier: APPLICATION_ROLE_UNIVERSAL_IDENTIFIER,
    });

    expect(errors).toEqual([
      'Agent "lost-assistant" references role "missing-role", which is not defined by this application.',
    ]);
  });
});
