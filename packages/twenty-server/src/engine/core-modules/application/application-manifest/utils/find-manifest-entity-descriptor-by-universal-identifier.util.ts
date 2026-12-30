import {
  getRoleTargetUniversalIdentifier,
  getRecordsPermissionsFromRoleManifest,
  getRowLevelPermissionPredicatesFromRoleManifest,
  type Manifest,
  type RoleManifest,
  normalizeLegacyCompliantRoleManifest,
} from 'twenty-shared/application';
import { type AllMetadataName } from 'twenty-shared/metadata';
import { isDefined } from 'twenty-shared/utils';

export type ManifestEntityDescriptor = {
  entityKind: string;
  label?: string;
};

type ManifestEntityCandidate = {
  universalIdentifier: string;
  label?: string;
};

type ManifestEntityRegistryEntry = {
  entityKind: string;
  getCandidates: (manifest: Manifest) => ManifestEntityCandidate[];
};

const NO_MANIFEST_CANDIDATES: ManifestEntityCandidate[] = [];

const getNormalizedRoles = (manifest: Manifest): RoleManifest[] =>
  (manifest.roles ?? []).map((role) =>
    normalizeLegacyCompliantRoleManifest({
      role,
      applicationUniversalIdentifier: manifest.application.universalIdentifier,
    }),
  );

const toCandidates = <T extends { universalIdentifier?: string }>(
  entities: T[] | undefined,
  getLabel: (entity: T) => string | undefined,
): ManifestEntityCandidate[] =>
  (entities ?? [])
    .filter((entity): entity is T & { universalIdentifier: string } =>
      isDefined(entity.universalIdentifier),
    )
    .map((entity) => ({
      universalIdentifier: entity.universalIdentifier,
      label: getLabel(entity),
    }));

export const MANIFEST_ENTITY_REGISTRY: Record<
  AllMetadataName,
  ManifestEntityRegistryEntry
> = {
  objectMetadata: {
    entityKind: 'object',
    getCandidates: (manifest) =>
      toCandidates(manifest.objects, (object) => object.labelSingular),
  },
  fieldMetadata: {
    entityKind: 'field',
    getCandidates: (manifest) => [
      ...toCandidates(manifest.fields, (field) => field.label),
      ...(manifest.objects ?? []).flatMap((object) =>
        toCandidates(object.fields, (field) => field.label),
      ),
    ],
  },
  role: {
    entityKind: 'role',
    getCandidates: (manifest) =>
      toCandidates(manifest.roles, (role) => role.label),
  },
  permissionFlag: {
    entityKind: 'permission flag',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.permissionFlags,
        (permissionFlag) => permissionFlag.label,
      ),
  },
  skill: {
    entityKind: 'skill',
    getCandidates: (manifest) =>
      toCandidates(manifest.skills, (skill) => skill.label),
  },
  agent: {
    entityKind: 'agent',
    getCandidates: (manifest) =>
      toCandidates(manifest.agents, (agent) => agent.label),
  },
  connectionProvider: {
    entityKind: 'connection provider',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.connectionProviders,
        (connectionProvider) => connectionProvider.displayName,
      ),
  },
  eventMetadata: {
    entityKind: 'event',
    getCandidates: (manifest) =>
      toCandidates(manifest.events, (event) => event.label),
  },
  messagingProvider: {
    entityKind: 'messaging provider',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.messagingProviders,
        (messagingProvider) => messagingProvider.displayName,
      ),
  },
  timelineActivityType: {
    entityKind: 'timeline activity type',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.timelineActivityTypes,
        (timelineActivityType) => timelineActivityType.label,
      ),
  },
  settingsMenuItem: {
    entityKind: 'settings menu item',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.settingsMenuItems,
        (settingsMenuItem) => settingsMenuItem.title,
      ),
  },
  view: {
    entityKind: 'view',
    getCandidates: (manifest) =>
      toCandidates(manifest.views, (view) => view.name),
  },
  pageLayout: {
    entityKind: 'page layout',
    getCandidates: (manifest) =>
      toCandidates(manifest.pageLayouts, (pageLayout) => pageLayout.name),
  },
  pageLayoutTab: {
    entityKind: 'page layout tab',
    getCandidates: (manifest) => [
      ...toCandidates(
        manifest.pageLayoutTabs,
        (pageLayoutTab) => pageLayoutTab.title,
      ),
      ...(manifest.pageLayouts ?? []).flatMap((pageLayout) =>
        toCandidates(pageLayout.tabs, (pageLayoutTab) => pageLayoutTab.title),
      ),
    ],
  },
  pageLayoutFilter: {
    entityKind: 'page layout filter',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  pageLayoutFilterBinding: {
    entityKind: 'page layout filter binding',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  pageLayoutWidget: {
    entityKind: 'page layout widget',
    getCandidates: (manifest) => [
      ...toCandidates(manifest.pageLayoutWidgets, (widget) => widget.title),
      ...(manifest.pageLayoutTabs ?? []).flatMap((pageLayoutTab) =>
        toCandidates(pageLayoutTab.widgets, (widget) => widget.title),
      ),
      ...(manifest.pageLayouts ?? []).flatMap((pageLayout) =>
        (pageLayout.tabs ?? []).flatMap((pageLayoutTab) =>
          toCandidates(pageLayoutTab.widgets, (widget) => widget.title),
        ),
      ),
    ],
  },
  commandMenuItem: {
    entityKind: 'command menu item',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.commandMenuItems,
        (commandMenuItem) => commandMenuItem.label,
      ),
  },
  logicFunction: {
    entityKind: 'logic function',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.logicFunctions,
        (logicFunction) => logicFunction.name,
      ),
  },
  frontComponent: {
    entityKind: 'front component',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.frontComponents,
        (frontComponent) => frontComponent.name,
      ),
  },
  navigationMenuItem: {
    entityKind: 'navigation menu item',
    getCandidates: (manifest) =>
      toCandidates(
        manifest.navigationMenuItems,
        (navigationMenuItem) => navigationMenuItem.name,
      ),
  },
  index: {
    entityKind: 'index',
    getCandidates: (manifest) =>
      toCandidates(manifest.indexes, () => undefined),
  },
  viewField: {
    entityKind: 'view field',
    getCandidates: (manifest) => [
      ...toCandidates(manifest.viewFields, () => undefined),
      ...(manifest.views ?? []).flatMap((view) =>
        toCandidates(view.fields, () => undefined),
      ),
    ],
  },
  viewFieldGroup: {
    entityKind: 'view field group',
    getCandidates: (manifest) =>
      (manifest.views ?? []).flatMap((view) =>
        toCandidates(view.fieldGroups, (fieldGroup) => fieldGroup.name),
      ),
  },
  viewGroup: {
    entityKind: 'view group',
    getCandidates: (manifest) =>
      (manifest.views ?? []).flatMap((view) =>
        toCandidates(view.groups, () => undefined),
      ),
  },
  viewSort: {
    entityKind: 'view sort',
    getCandidates: (manifest) =>
      (manifest.views ?? []).flatMap((view) =>
        toCandidates(view.sorts, () => undefined),
      ),
  },
  viewFilter: {
    entityKind: 'view filter',
    getCandidates: (manifest) =>
      (manifest.views ?? []).flatMap((view) =>
        toCandidates(view.filters, () => undefined),
      ),
  },
  viewFilterGroup: {
    entityKind: 'view filter group',
    getCandidates: (manifest) =>
      (manifest.views ?? []).flatMap((view) =>
        toCandidates(view.filterGroups, () => undefined),
      ),
  },
  objectPermission: {
    entityKind: 'object permission',
    getCandidates: (manifest) =>
      getNormalizedRoles(manifest).flatMap((role) =>
        toCandidates(
          getRecordsPermissionsFromRoleManifest({ role }).objectPermissions,
          () => undefined,
        ),
      ),
  },
  fieldPermission: {
    entityKind: 'field permission',
    getCandidates: (manifest) =>
      getNormalizedRoles(manifest).flatMap((role) =>
        toCandidates(
          getRecordsPermissionsFromRoleManifest({ role }).fieldPermissions,
          () => undefined,
        ),
      ),
  },
  rowLevelPermissionPredicate: {
    entityKind: 'row-level permission predicate',
    getCandidates: (manifest) =>
      getNormalizedRoles(manifest).flatMap((role) =>
        toCandidates(
          getRowLevelPermissionPredicatesFromRoleManifest({ role }).predicates,
          () => undefined,
        ),
      ),
  },
  rowLevelPermissionPredicateGroup: {
    entityKind: 'row-level permission predicate group',
    getCandidates: (manifest) =>
      getNormalizedRoles(manifest).flatMap((role) =>
        toCandidates(
          getRowLevelPermissionPredicatesFromRoleManifest({ role })
            .predicateGroups,
          () => undefined,
        ),
      ),
  },
  roleTarget: {
    entityKind: 'role target',
    getCandidates: (manifest) =>
      (manifest.agents ?? [])
        .filter((agent) => isDefined(agent.roleUniversalIdentifier))
        .map((agent) => ({
          universalIdentifier: getRoleTargetUniversalIdentifier({
            applicationUniversalIdentifier:
              manifest.application.universalIdentifier,
            agentUniversalIdentifier: agent.universalIdentifier,
          }),
          label: agent.label,
        })),
  },
  rolePermissionFlag: {
    entityKind: 'role permission flag',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  roleApplication: {
    entityKind: 'role application',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  webhook: {
    entityKind: 'webhook',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  trigger: {
    entityKind: 'trigger',
    getCandidates: (manifest) =>
      toCandidates(
        [...manifest.logicFunctions, ...manifest.agents].flatMap<{
          universalIdentifier: string;
        }>(({ triggers }) => triggers ?? []),
        () => undefined,
      ),
  },
  mcpServer: {
    entityKind: 'MCP server',
    getCandidates: (manifest) =>
      toCandidates(manifest.mcpServers, (mcpServer) => mcpServer.label),
  },
  applicationVariable: {
    entityKind: 'application variable',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  searchFieldMetadata: {
    entityKind: 'search field',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  workflow: {
    entityKind: 'workflow',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  workflowVersion: {
    entityKind: 'workflow version',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  rowLevelPermissionRule: {
    entityKind: 'row-level permission rule',
    getCandidates: (manifest) =>
      getNormalizedRoles(manifest).flatMap((role) =>
        toCandidates(
          getRecordsPermissionsFromRoleManifest({ role })
            .rowLevelPermissionRules,
          () => undefined,
        ),
      ),
  },
  fieldMetadataOption: {
    entityKind: 'field option',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
  relatedRecordPath: {
    entityKind: 'related record path',
    getCandidates: (manifest) =>
      toCandidates(manifest.relatedRecordPaths, () => undefined),
  },
  validationRule: {
    entityKind: 'validation rule',
    getCandidates: (manifest) =>
      toCandidates(manifest.validationRules, (rule) => rule.name),
  },
  agentChatChannel: {
    entityKind: 'inbox channel',
    getCandidates: (manifest) =>
      toCandidates(manifest.inboxChannels, (channel) => channel.name),
  },
  agentChatChannelRole: {
    entityKind: 'chat channel role',
    getCandidates: () => NO_MANIFEST_CANDIDATES,
  },
};

const MANIFEST_ENTITY_REGISTRY_ENTRIES = Object.values(
  MANIFEST_ENTITY_REGISTRY,
);

export const findManifestEntityDescriptorByUniversalIdentifier = ({
  manifest,
  universalIdentifier,
}: {
  manifest: Manifest;
  universalIdentifier: string;
}): ManifestEntityDescriptor | undefined => {
  for (const {
    entityKind,
    getCandidates,
  } of MANIFEST_ENTITY_REGISTRY_ENTRIES) {
    const match = getCandidates(manifest).find(
      (candidate) => candidate.universalIdentifier === universalIdentifier,
    );

    if (isDefined(match)) {
      return { entityKind, label: match.label };
    }
  }

  return undefined;
};
