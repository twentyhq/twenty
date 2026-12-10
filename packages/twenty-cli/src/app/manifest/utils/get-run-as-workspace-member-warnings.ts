import {
  type EventManifest,
  getEventSchemaConnectionPropertyName,
  type LegacyCompliantRoleManifest,
  type LogicFunctionManifest,
} from 'twenty-shared/application';
import { SystemPermissionFlag } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { type InputSchemaProperty } from 'twenty-shared/workflow';

type RunAsWorkspaceMemberWarningsManifest = {
  application?: { defaultRoleUniversalIdentifier: string };
  roles: Pick<
    LegacyCompliantRoleManifest,
    | 'universalIdentifier'
    | 'canUpdateAllSettings'
    | 'permissionFlagUniversalIdentifiers'
  >[];
  events?: Pick<EventManifest, 'name' | 'schema'>[];
  logicFunctions?: Pick<
    LogicFunctionManifest,
    'name' | 'universalIdentifier' | 'workflowActionTriggerSettings'
  >[];
};

const hasConnectionInput = (property: InputSchemaProperty): boolean =>
  property.format === 'connection' ||
  (isDefined(property.items) && hasConnectionInput(property.items)) ||
  Object.values(property.properties ?? {}).some(hasConnectionInput);

export const getRunAsWorkspaceMemberWarnings = (
  manifest: RunAsWorkspaceMemberWarningsManifest,
): string[] => {
  const connectionEntityLabels = [
    ...(manifest.events ?? [])
      .filter((event) =>
        isDefined(getEventSchemaConnectionPropertyName(event.schema ?? {})),
      )
      .map((event) => `event "${event.name}"`),
    ...(manifest.logicFunctions ?? [])
      .filter((logicFunction) =>
        (logicFunction.workflowActionTriggerSettings?.inputSchema ?? []).some(
          hasConnectionInput,
        ),
      )
      .map(
        (logicFunction) =>
          `workflow step "${logicFunction.name ?? logicFunction.universalIdentifier}"`,
      ),
  ];

  if (connectionEntityLabels.length === 0) {
    return [];
  }

  const applicationRole = manifest.roles.find(
    (role) =>
      role.universalIdentifier ===
      manifest.application?.defaultRoleUniversalIdentifier,
  );

  const isRunAsWorkspaceMemberGranted =
    applicationRole?.canUpdateAllSettings ||
    (applicationRole?.permissionFlagUniversalIdentifiers ?? []).includes(
      SystemPermissionFlag.RUN_AS_WORKSPACE_MEMBER,
    );

  if (isRunAsWorkspaceMemberGranted) {
    return [];
  }

  return [
    `The ${connectionEntityLabels.join(', ')} take a connection, but the application role does not grant SystemPermissionFlag.RUN_AS_WORKSPACE_MEMBER: workspace workflows can only use connections shared with the workspace, not members' personal ones.`,
  ];
};
