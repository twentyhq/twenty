import {
  type AgentManifest,
  diffGrants,
  type LegacyCompliantRoleManifest,
  normalizeLegacyCompliantRoleManifest,
  type ObjectManifest,
  type PermissionFlagManifest,
  type RecordsPermissionAction,
  type RoleGrant,
} from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { STANDARD_OBJECTS } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

type ObjectDescriptor = Pick<
  ObjectManifest,
  'universalIdentifier' | 'nameSingular'
>;

type PermissionFlagDescriptor = Pick<
  PermissionFlagManifest,
  'universalIdentifier' | 'key' | 'permissionType'
>;

type AgentNamesByRoleUniversalIdentifier = Map<string, string[]>;

const RECORDS_ACTION_LABELS = {
  canReadAllRecords: 'read',
  canCreateAllRecords: 'create',
  canUpdateAllRecords: 'update',
  canSoftDeleteAllRecords: 'soft-delete',
  canDestroyAllRecords: 'destroy',
} as const satisfies Record<RecordsPermissionAction, string>;

const buildSystemPermissionFlagNameByUniversalIdentifier = (
  systemPermissionFlag: Record<string, string>,
): Map<string, string> => {
  const nameByUniversalIdentifier = new Map<string, string>();

  for (const [name, universalIdentifier] of Object.entries(
    systemPermissionFlag,
  )) {
    if (!nameByUniversalIdentifier.has(universalIdentifier)) {
      nameByUniversalIdentifier.set(universalIdentifier, name);
    }
  }

  return nameByUniversalIdentifier;
};

const STANDARD_OBJECT_NAME_BY_UNIVERSAL_IDENTIFIER = Object.fromEntries(
  Object.entries(STANDARD_OBJECTS).map(([name, { universalIdentifier }]) => [
    universalIdentifier,
    name,
  ]),
);

const describeGrant = ({
  grant,
  objects,
  permissionFlags,
  systemPermissionFlagNameByUniversalIdentifier,
}: {
  grant: RoleGrant;
  objects: ObjectDescriptor[];
  permissionFlags: PermissionFlagDescriptor[];
  systemPermissionFlagNameByUniversalIdentifier: Map<string, string>;
}): string => {
  const describeObject = (objectUniversalIdentifier: string) =>
    objects.find(
      (object) => object.universalIdentifier === objectUniversalIdentifier,
    )?.nameSingular ??
    STANDARD_OBJECT_NAME_BY_UNIVERSAL_IDENTIFIER[objectUniversalIdentifier] ??
    objectUniversalIdentifier;

  switch (grant.type) {
    case 'ALL_OBJECT_RECORDS':
      return `${RECORDS_ACTION_LABELS[grant.action]} all object records`;
    case 'ALL_SETTINGS':
      return 'update all settings';
    case 'ALL_TOOLS':
      return 'access all tools';
    case 'ALL_APPLICATIONS':
      return 'access all applications';
    case 'ALL_INBOX_CHANNELS':
      return 'access all inbox channels';
    case 'APPLICATION':
      return grant.action === 'canAccessApplication'
        ? `access application ${grant.applicationUniversalIdentifier}`
        : `every permission flag of application ${grant.applicationUniversalIdentifier}`;
    case 'PERMISSION_FLAG': {
      const flagKey =
        permissionFlags.find(
          (flag) =>
            flag.universalIdentifier ===
            grant.permissionFlagUniversalIdentifier,
        )?.key ??
        systemPermissionFlagNameByUniversalIdentifier.get(
          grant.permissionFlagUniversalIdentifier,
        ) ??
        grant.permissionFlagUniversalIdentifier;

      return `permission flag ${flagKey}`;
    }
    case 'OBJECT_RECORDS':
      return `${RECORDS_ACTION_LABELS[grant.action]} ${describeObject(grant.objectUniversalIdentifier)} records`;
    case 'FIELD_VALUE':
      return `${grant.action === 'canReadFieldValue' ? 'read' : 'update'} field ${grant.fieldUniversalIdentifier} of ${describeObject(grant.objectUniversalIdentifier)}`;
    case 'ROW_LEVEL_RESTRICTION':
      return `${describeObject(grant.objectUniversalIdentifier)} records without the row-level restriction`;
  }
};

const describeAgentList = (agentNames: string[]): string =>
  agentNames.map((name) => `"${name}"`).join(', ');

const groupAgentNamesByRoleUniversalIdentifier = ({
  agents,
  defaultRoleUniversalIdentifier,
}: {
  agents: AgentManifest[];
  defaultRoleUniversalIdentifier: string;
}): AgentNamesByRoleUniversalIdentifier => {
  const agentNamesByRoleUniversalIdentifier: AgentNamesByRoleUniversalIdentifier =
    new Map();

  for (const agent of agents) {
    if (
      !isDefined(agent.roleUniversalIdentifier) ||
      agent.roleUniversalIdentifier === defaultRoleUniversalIdentifier
    ) {
      continue;
    }

    agentNamesByRoleUniversalIdentifier.set(agent.roleUniversalIdentifier, [
      ...(agentNamesByRoleUniversalIdentifier.get(
        agent.roleUniversalIdentifier,
      ) ?? []),
      agent.name,
    ]);
  }

  return agentNamesByRoleUniversalIdentifier;
};

const validateAgentRolesAreDefined = ({
  agentNamesByRoleUniversalIdentifier,
  roles,
}: {
  agentNamesByRoleUniversalIdentifier: AgentNamesByRoleUniversalIdentifier;
  roles: LegacyCompliantRoleManifest[];
}): string[] =>
  [...agentNamesByRoleUniversalIdentifier]
    .filter(
      ([roleUniversalIdentifier]) =>
        !roles.some(
          (role) => role.universalIdentifier === roleUniversalIdentifier,
        ),
    )
    .map(
      ([roleUniversalIdentifier, agentNames]) =>
        `Agent ${describeAgentList(agentNames)} references role "${roleUniversalIdentifier}", which is not defined by this application.`,
    );

const validateAgentRolesAreCoveredByApplicationRole = ({
  agentNamesByRoleUniversalIdentifier,
  applicationRole,
  roles,
  objects,
  permissionFlags,
  applicationUniversalIdentifier,
  systemPermissionFlagNameByUniversalIdentifier,
}: {
  agentNamesByRoleUniversalIdentifier: AgentNamesByRoleUniversalIdentifier;
  applicationRole: LegacyCompliantRoleManifest;
  roles: LegacyCompliantRoleManifest[];
  objects: ObjectDescriptor[];
  permissionFlags: PermissionFlagDescriptor[];
  applicationUniversalIdentifier: string;
  systemPermissionFlagNameByUniversalIdentifier: Map<string, string>;
}): string[] => {
  return [...agentNamesByRoleUniversalIdentifier].flatMap(
    ([roleUniversalIdentifier, agentNames]) => {
      const agentRole = roles.find(
        (role) => role.universalIdentifier === roleUniversalIdentifier,
      );

      if (!isDefined(agentRole)) {
        return [];
      }

      const uncoveredGrants = diffGrants({
        requested: normalizeLegacyCompliantRoleManifest({
          role: agentRole,
          applicationUniversalIdentifier,
        }),
        granted: normalizeLegacyCompliantRoleManifest({
          role: applicationRole,
          applicationUniversalIdentifier,
        }),
        permissionFlags: permissionFlags.map(
          ({ universalIdentifier, permissionType }) => ({
            universalIdentifier,
            permissionType: permissionType ?? 'tool',
            applicationUniversalIdentifier,
          }),
        ),
      });

      if (uncoveredGrants.length === 0) {
        return [];
      }

      const grantList = uncoveredGrants
        .map((grant) =>
          describeGrant({
            grant,
            objects,
            permissionFlags,
            systemPermissionFlagNameByUniversalIdentifier,
          }),
        )
        .join(', ');

      return [
        `Role "${agentRole.label}" used by agent ${describeAgentList(agentNames)} grants more than the application role "${applicationRole.label}": ${grantList}. The application role must cover every permission an agent role grants.`,
      ];
    },
  );
};

export const validateAgentRolesWithinApplicationRole = ({
  applicationUniversalIdentifier,
  agents,
  roles,
  objects,
  permissionFlags,
  defaultRoleUniversalIdentifier,
  systemPermissionFlag = SystemPermissionFlag,
}: {
  applicationUniversalIdentifier: string;
  agents: AgentManifest[];
  roles: LegacyCompliantRoleManifest[];
  objects: ObjectDescriptor[];
  permissionFlags: PermissionFlagDescriptor[];
  defaultRoleUniversalIdentifier: string;
  systemPermissionFlag?: Record<string, string>;
}): string[] => {
  const applicationRole = roles.find(
    (role) => role.universalIdentifier === defaultRoleUniversalIdentifier,
  );
  const agentNamesByRoleUniversalIdentifier =
    groupAgentNamesByRoleUniversalIdentifier({
      agents,
      defaultRoleUniversalIdentifier,
    });

  return [
    ...validateAgentRolesAreDefined({
      agentNamesByRoleUniversalIdentifier,
      roles,
    }),
    ...(isDefined(applicationRole)
      ? validateAgentRolesAreCoveredByApplicationRole({
          agentNamesByRoleUniversalIdentifier,
          applicationRole,
          roles,
          objects,
          permissionFlags,
          applicationUniversalIdentifier,
          systemPermissionFlagNameByUniversalIdentifier:
            buildSystemPermissionFlagNameByUniversalIdentifier(
              systemPermissionFlag,
            ),
        })
      : []),
  ];
};
