import { buildUniversalFlatFieldMetadataOptionsForField } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/build-universal-flat-field-metadata-options-for-field.util';
import { Injectable } from '@nestjs/common';

import {
  type Manifest,
  type PageLayoutManifest,
  type PageLayoutTabManifest,
  normalizePageLayoutTabManifest,
  getDeclaredLegacyRoleRecordsPermissionsKeys,
  normalizeLegacyCompliantRoleManifest,
  serializeApplicationVariableValue,
} from 'twenty-shared/application';
import { MAX_CUSTOM_INDEXES_PER_OBJECT } from 'twenty-shared/constants';
import {
  type ExpressionFieldDescriptor,
  FieldMetadataType,
} from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fromAgentManifestToUniversalFlatRoleTarget } from 'src/engine/core-modules/application/application-manifest/converters/from-agent-manifest-to-universal-flat-role-target.util';
import { fromApplicationVariableManifestToUniversalFlatApplicationVariable } from 'src/engine/core-modules/application/application-manifest/converters/from-application-variable-manifest-to-universal-flat-application-variable.util';
import { fromCommandMenuItemManifestToUniversalFlatCommandMenuItem } from 'src/engine/core-modules/application/application-manifest/converters/from-command-menu-item-manifest-to-universal-flat-command-menu-item.util';
import { fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-records-permissions.util';
import { getConnectionProviderManifestLogicFunctionReferences } from 'src/engine/core-modules/application/application-manifest/utils/get-connection-provider-manifest-logic-function-references.util';
import { fromConnectionProviderManifestToUniversalFlatConnectionProvider } from 'src/engine/core-modules/application/application-manifest/converters/from-connection-provider-manifest-to-universal-flat-connection-provider.util';
import { fromMcpServerManifestToUniversalFlatMcpServer } from 'src/engine/core-modules/application/application-manifest/converters/from-mcp-server-manifest-to-universal-flat-mcp-server.util';
import { fromMessagingProviderManifestToUniversalFlatMessagingProviderOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-messaging-provider-manifest-to-universal-flat-messaging-provider-or-throw.util';
import { findConditionalAvailabilityObjectUniversalIdentifier } from 'src/engine/core-modules/application/application-manifest/utils/find-conditional-availability-object-universal-identifier.util';
import { listConditionalAvailabilityFields } from 'src/engine/core-modules/application/application-manifest/utils/list-conditional-availability-fields.util';
import { setFormulaFieldTreesThroughMutation } from 'src/engine/core-modules/application/application-manifest/utils/set-formula-field-trees-through-mutation.util';
import { fromEventManifestToUniversalFlatEventMetadata } from 'src/engine/core-modules/application/application-manifest/converters/from-event-manifest-to-universal-flat-event-metadata.util';
import { fromFieldManifestToUniversalFlatFieldMetadata } from 'src/engine/core-modules/application/application-manifest/converters/from-field-manifest-to-universal-flat-field-metadata.util';
import { fromFrontComponentManifestToUniversalFlatFrontComponent } from 'src/engine/core-modules/application/application-manifest/converters/from-front-component-manifest-to-universal-flat-front-component.util';
import { fromIndexManifestToUniversalFlatIndex } from 'src/engine/core-modules/application/application-manifest/converters/from-index-manifest-to-universal-flat-index.util';
import { fromInboxChannelManifestToUniversalFlatInboxChannel } from 'src/engine/core-modules/application/application-manifest/converters/from-inbox-channel-manifest-to-universal-flat-inbox-channel.util';
import { fromInboxChannelRoleToUniversalFlatInboxChannelRole } from 'src/engine/core-modules/application/application-manifest/converters/from-inbox-channel-role-to-universal-flat-inbox-channel-role.util';
import { fromResolvableTriggerManifestToUniversalFlatTrigger } from 'src/engine/core-modules/application/application-manifest/converters/from-resolvable-trigger-manifest-to-universal-flat-trigger.util';
import { listResolvableTriggerManifests } from 'src/engine/core-modules/application/application-manifest/utils/list-resolvable-trigger-manifests.util';
import { fromLogicFunctionManifestToUniversalFlatLogicFunction } from 'src/engine/core-modules/application/application-manifest/converters/from-logic-function-manifest-to-universal-flat-logic-function.util';
import { fromNavigationMenuItemManifestToUniversalFlatNavigationMenuItem } from 'src/engine/core-modules/application/application-manifest/converters/from-navigation-menu-item-manifest-to-universal-flat-navigation-menu-item.util';
import { fromObjectManifestToUniversalFlatObjectMetadata } from 'src/engine/core-modules/application/application-manifest/converters/from-object-manifest-to-universal-flat-object-metadata.util';
import { fromPageLayoutManifestToUniversalFlatPageLayout } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-manifest-to-universal-flat-page-layout.util';
import { fromPageLayoutTabManifestToUniversalFlatPageLayoutTab } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-tab-manifest-to-universal-flat-page-layout-tab.util';
import { fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-widget-manifest-to-universal-flat-page-layout-widget.util';
import { fromPermissionFlagManifestToUniversalFlatPermissionFlag } from 'src/engine/core-modules/application/application-manifest/converters/from-permission-flag-manifest-to-universal-flat-permission-flag.util';
import { fromPermissionFlagToUniversalFlatRolePermissionFlag } from 'src/engine/core-modules/application/application-manifest/converters/from-permission-flag-to-universal-flat-role-permission-flag.util';
import { fromRoleManifestToUniversalFlatRole } from 'src/engine/core-modules/application/application-manifest/converters/from-role-manifest-to-universal-flat-role.util';
import { fromRelatedRecordPathManifestToUniversalFlatRelatedRecordPath } from 'src/engine/core-modules/application/application-manifest/converters/from-related-record-path-manifest-to-universal-flat-related-record-path.util';
import { fromSkillManifestToUniversalFlatSkill } from 'src/engine/core-modules/application/application-manifest/converters/from-skill-manifest-to-universal-flat-skill.util';
import { fromTimelineActivityTypeManifestToUniversalFlatTimelineActivityType } from 'src/engine/core-modules/application/application-manifest/converters/from-timeline-activity-type-manifest-to-universal-flat-timeline-activity-type.util';
import { fromSettingsMenuItemManifestToUniversalFlatSettingsMenuItem } from 'src/engine/core-modules/application/application-manifest/converters/from-settings-menu-item-manifest-to-universal-flat-settings-menu-item.util';
import { getLegacySettingsMenuItemManifests } from 'src/engine/core-modules/application/application-manifest/utils/get-legacy-settings-menu-item-manifests.util';
import { fromViewFieldGroupManifestToUniversalFlatViewFieldGroup } from 'src/engine/core-modules/application/application-manifest/converters/from-view-field-group-manifest-to-universal-flat-view-field-group.util';
import { fromViewFieldManifestToUniversalFlatViewField } from 'src/engine/core-modules/application/application-manifest/converters/from-view-field-manifest-to-universal-flat-view-field.util';
import { fromViewFilterGroupManifestToUniversalFlatViewFilterGroup } from 'src/engine/core-modules/application/application-manifest/converters/from-view-filter-group-manifest-to-universal-flat-view-filter-group.util';
import { fromViewFilterManifestToUniversalFlatViewFilter } from 'src/engine/core-modules/application/application-manifest/converters/from-view-filter-manifest-to-universal-flat-view-filter.util';
import { fromViewGroupManifestToUniversalFlatViewGroup } from 'src/engine/core-modules/application/application-manifest/converters/from-view-group-manifest-to-universal-flat-view-group.util';
import { findInactiveFieldMetadataOptionValues } from 'src/engine/core-modules/application/application-manifest/utils/find-inactive-field-metadata-option-values.util';
import { fromViewManifestToUniversalFlatView } from 'src/engine/core-modules/application/application-manifest/converters/from-view-manifest-to-universal-flat-view.util';
import { fromViewSortManifestToUniversalFlatViewSort } from 'src/engine/core-modules/application/application-manifest/converters/from-view-sort-manifest-to-universal-flat-view-sort.util';
import {
  ApplicationException,
  ApplicationExceptionCode,
} from 'src/engine/core-modules/application/application.exception';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { buildDatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/utils/build-database-event-trigger-manifest-lookup.util';
import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { fromApplicationPermissionGrantToUniversalFlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/utils/from-application-permission-grant-to-universal-flat-role-application.util';
import { type UniversalSyncableFlatEntity } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-from.type';
import { type UniversalFlatEntityMaps } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-entity-maps.type';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';

const CONNECTION_FLOW_HOOKS = new Set([
  'identifyAccount',
  'authorize',
  'callback',
]);

type ConversionContext = {
  applicationUniversalIdentifier: string;
  now: string;
};

const addFlatEntity = <TFlatEntity extends UniversalSyncableFlatEntity>(
  flatEntityMaps: UniversalFlatEntityMaps<TFlatEntity>,
  flatEntity: TFlatEntity,
) =>
  addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
    universalFlatEntity: flatEntity,
    universalFlatEntityMapsToMutate: flatEntityMaps,
  });

const addFlatEntities = <
  TFlatEntity extends UniversalSyncableFlatEntity,
  TManifest,
>(
  flatEntityMaps: UniversalFlatEntityMaps<TFlatEntity>,
  manifests: TManifest[] | undefined,
  toFlatEntity: (manifest: TManifest) => TFlatEntity,
) => {
  for (const manifest of manifests ?? []) {
    addFlatEntity(flatEntityMaps, toFlatEntity(manifest));
  }
};

@Injectable()
export class ComputeApplicationManifestAllUniversalFlatEntityMapsService {
  compute({
    manifest,
    ownerFlatApplication,
    existingAllFlatEntityMaps,
    now,
  }: {
    manifest: Manifest;
    ownerFlatApplication: FlatApplication;
    // Triggers can listen on any object of the workspace, not only the app's own
    existingAllFlatEntityMaps: AllFlatEntityMaps;
    now: string;
  }): AllFlatEntityMaps {
    const flatEntityMaps = createEmptyAllFlatEntityMaps();

    const {
      universalIdentifier: applicationUniversalIdentifier,
      sourceType: applicationSourceType,
    } = ownerFlatApplication;
    const conversionContext = { applicationUniversalIdentifier, now };

    for (const objectManifest of manifest.objects) {
      const flatObjectMetadata =
        fromObjectManifestToUniversalFlatObjectMetadata({
          objectManifest,
          ...conversionContext,
        });

      addFlatEntity(flatEntityMaps.flatObjectMetadataMaps, flatObjectMetadata);

      for (const fieldManifest of objectManifest.fields) {
        const enrichedFieldManifest = {
          ...fieldManifest,
          objectUniversalIdentifier: objectManifest.universalIdentifier,
        };

        const flatFieldMetadata = fromFieldManifestToUniversalFlatFieldMetadata(
          {
            fieldManifest: enrichedFieldManifest,
            ...conversionContext,
            objectLabelIdentifierFieldMetadataUniversalIdentifier:
              objectManifest.labelIdentifierFieldMetadataUniversalIdentifier,
            objectIsSearchable: flatObjectMetadata.isSearchable,
          },
        );

        this.addFieldMetadataAndOptions({
          universalFlatFieldMetadata: flatFieldMetadata,
          conversionContext,
          flatEntityMaps,
        });
      }
    }

    for (const fieldManifest of manifest.fields) {
      const flatFieldMetadata = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: fieldManifest,
        ...conversionContext,
        objectLabelIdentifierFieldMetadataUniversalIdentifier:
          flatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
            fieldManifest.objectUniversalIdentifier
          ]?.labelIdentifierFieldMetadataUniversalIdentifier,
        objectIsSearchable:
          flatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
            fieldManifest.objectUniversalIdentifier
          ]?.isSearchable,
        existingObjectApplicationUniversalIdentifier:
          existingAllFlatEntityMaps.flatObjectMetadataMaps
            .byUniversalIdentifier[fieldManifest.objectUniversalIdentifier]
            ?.applicationUniversalIdentifier,
      });

      this.addFieldMetadataAndOptions({
        universalFlatFieldMetadata: flatFieldMetadata,
        conversionContext,
        flatEntityMaps,
      });
    }

    const indexCountByObjectUniversalIdentifier = new Map<string, number>();
    const fieldsByObjectUniversalIdentifier = new Map<
      string,
      UniversalFlatFieldMetadata[]
    >();

    for (const flatField of Object.values(
      flatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier,
    )) {
      if (!isDefined(flatField)) {
        continue;
      }

      const bucket =
        fieldsByObjectUniversalIdentifier.get(
          flatField.objectMetadataUniversalIdentifier,
        ) ?? [];

      if (bucket.length === 0) {
        fieldsByObjectUniversalIdentifier.set(
          flatField.objectMetadataUniversalIdentifier,
          bucket,
        );
      }

      bucket.push(flatField);
    }

    for (const indexManifest of manifest.indexes ?? []) {
      const flatObjectMetadata =
        flatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
          indexManifest.objectUniversalIdentifier
        ];

      if (!isDefined(flatObjectMetadata)) {
        throw new Error(
          `Index "${indexManifest.universalIdentifier}" references unknown object ${indexManifest.objectUniversalIdentifier}`,
        );
      }

      const nextCount =
        (indexCountByObjectUniversalIdentifier.get(
          indexManifest.objectUniversalIdentifier,
        ) ?? 0) + 1;

      if (nextCount > MAX_CUSTOM_INDEXES_PER_OBJECT) {
        throw new Error(
          `Application declares more than ${MAX_CUSTOM_INDEXES_PER_OBJECT} indexes on object ${indexManifest.objectUniversalIdentifier}`,
        );
      }

      indexCountByObjectUniversalIdentifier.set(
        indexManifest.objectUniversalIdentifier,
        nextCount,
      );

      addFlatEntity(
        flatEntityMaps.flatIndexMaps,
        fromIndexManifestToUniversalFlatIndex({
          indexManifest,
          flatObjectMetadata,
          objectFlatFieldMetadatas:
            fieldsByObjectUniversalIdentifier.get(
              flatObjectMetadata.universalIdentifier,
            ) ?? [],
          ...conversionContext,
        }),
      );
    }

    const connectionFlowLogicFunctionUniversalIdentifiers = new Set(
      (manifest.connectionProviders ?? []).flatMap((connectionProvider) =>
        getConnectionProviderManifestLogicFunctionReferences(connectionProvider)
          .filter(({ hook }) => CONNECTION_FLOW_HOOKS.has(hook))
          .map(({ universalIdentifier }) => universalIdentifier),
      ),
    );

    const databaseEventTriggerManifestLookup =
      buildDatabaseEventTriggerManifestLookup({
        manifestFlatEntityMaps: flatEntityMaps,
        existingFlatEntityMaps: existingAllFlatEntityMaps,
      });

    const allFlatEntityMapsList = [flatEntityMaps, existingAllFlatEntityMaps];

    const applicationEventUniversalIdentifiers = new Set(
      (manifest.events ?? []).map(
        (eventManifest) => eventManifest.universalIdentifier,
      ),
    );

    addFlatEntities(
      flatEntityMaps.flatLogicFunctionMaps,
      manifest.logicFunctions,
      (logicFunctionManifest) =>
        fromLogicFunctionManifestToUniversalFlatLogicFunction({
          logicFunctionManifest,
          applicationUniversalIdentifier,
          applicationSourceType,
          connectionFlowLogicFunctionUniversalIdentifiers,
          now,
        }),
    );

    for (const triggerManifest of listResolvableTriggerManifests({
      manifest,
      applicationUniversalIdentifier,
      existingFlatTriggerMaps: existingAllFlatEntityMaps.flatTriggerMaps,
    })) {
      const universalFlatTrigger =
        fromResolvableTriggerManifestToUniversalFlatTrigger({
          triggerManifest,
          applicationUniversalIdentifier,
          lookup: databaseEventTriggerManifestLookup,
          declaredEventUniversalIdentifiers:
            applicationEventUniversalIdentifiers,
          now,
        });

      if (isDefined(universalFlatTrigger)) {
        addFlatEntity(flatEntityMaps.flatTriggerMaps, universalFlatTrigger);
      }
    }

    const settingsFrontComponentUniversalIdentifiers = new Set(
      [
        manifest.application.settingsFrontComponent?.universalIdentifier,
        ...(manifest.settingsMenuItems ?? []).map(
          (settingsMenuItemManifest) =>
            settingsMenuItemManifest.frontComponentUniversalIdentifier,
        ),
      ].filter(isDefined),
    );

    addFlatEntities(
      flatEntityMaps.flatFrontComponentMaps,
      manifest.frontComponents,
      (frontComponentManifest) =>
        fromFrontComponentManifestToUniversalFlatFrontComponent({
          frontComponentManifest,
          applicationUniversalIdentifier,
          isSettingsFrontComponent:
            settingsFrontComponentUniversalIdentifiers.has(
              frontComponentManifest.universalIdentifier,
            ),
          now,
        }),
    );

    addFlatEntities(
      flatEntityMaps.flatConnectionProviderMaps,
      manifest.connectionProviders,
      (connectionProviderManifest) =>
        fromConnectionProviderManifestToUniversalFlatConnectionProvider({
          connectionProviderManifest,
          ...conversionContext,
        }),
    );

    addFlatEntities(
      flatEntityMaps.flatMessagingProviderMaps,
      manifest.messagingProviders,
      (messagingProviderManifest) =>
        fromMessagingProviderManifestToUniversalFlatMessagingProviderOrThrow({
          messagingProviderManifest,
          ...conversionContext,
        }),
    );

    addFlatEntities(
      flatEntityMaps.flatMcpServerMaps,
      manifest.mcpServers,
      (mcpServerManifest) =>
        fromMcpServerManifestToUniversalFlatMcpServer({
          mcpServerManifest,
          ...conversionContext,
        }),
    );

    addFlatEntities(
      flatEntityMaps.flatRelatedRecordPathMaps,
      manifest.relatedRecordPaths,
      (relatedRecordPathManifest) =>
        fromRelatedRecordPathManifestToUniversalFlatRelatedRecordPath({
          relatedRecordPathManifest,
          ...conversionContext,
        }),
    );

    addFlatEntities(
      flatEntityMaps.flatEventMetadataMaps,
      manifest.events,
      (eventManifest) =>
        fromEventManifestToUniversalFlatEventMetadata({
          eventManifest,
          ...conversionContext,
        }),
    );

    addFlatEntities(
      flatEntityMaps.flatPermissionFlagMaps,
      manifest.permissionFlags,
      (permissionFlagManifest) =>
        fromPermissionFlagManifestToUniversalFlatPermissionFlag({
          permissionFlagManifest,
          ...conversionContext,
        }),
    );

    // Standard objects are not in the manifest, so the workspace ones come first
    const objectDefaultsByUniversalIdentifier = {
      ...existingAllFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier,
      ...flatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier,
    };

    for (const role of manifest.roles) {
      // A predicate that has no rule yet is still exported in the legacy properties
      const conflictingLegacyKeys = getDeclaredLegacyRoleRecordsPermissionsKeys(
        { role },
      ).filter(
        (legacyKey) =>
          legacyKey !== 'rowLevelPermissionPredicates' &&
          legacyKey !== 'rowLevelPermissionPredicateGroups',
      );

      if (
        isDefined(role.recordsPermissions) &&
        conflictingLegacyKeys.length > 0
      ) {
        throw new ApplicationException(
          `Role "${role.universalIdentifier}" declares recordsPermissions together with the legacy properties ${conflictingLegacyKeys.join(', ')}`,
          ApplicationExceptionCode.INVALID_INPUT,
        );
      }

      const roleManifest = normalizeLegacyCompliantRoleManifest({
        role,
        applicationUniversalIdentifier,
        objectDefaultsByUniversalIdentifier,
      });
      const universalFlatRole = fromRoleManifestToUniversalFlatRole({
        roleManifest,
        ...conversionContext,
      });

      addFlatEntity(flatEntityMaps.flatRoleMaps, universalFlatRole);

      addFlatEntities(
        flatEntityMaps.flatRolePermissionFlagMaps,
        roleManifest.permissionFlagUniversalIdentifiers,
        (permissionFlagUniversalIdentifier) =>
          fromPermissionFlagToUniversalFlatRolePermissionFlag({
            permissionFlagUniversalIdentifier,
            roleUniversalIdentifier: roleManifest.universalIdentifier,
            ...conversionContext,
          }),
      );

      addFlatEntities(
        flatEntityMaps.flatRoleApplicationMaps,
        roleManifest.applicationPermissions,
        (applicationPermissionGrant) =>
          fromApplicationPermissionGrantToUniversalFlatRoleApplication({
            applicationPermissionGrant,
            roleUniversalIdentifier: roleManifest.universalIdentifier,
            ...conversionContext,
          }),
      );

      const {
        objectPermissions,
        fieldPermissions,
        rules,
        predicateGroups: linkedPredicateGroups,
        predicates: linkedPredicates,
      } = fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow({
        roleManifest,
        ...conversionContext,
      });

      for (const fieldPermission of fieldPermissions) {
        addFlatEntity(flatEntityMaps.flatFieldPermissionMaps, fieldPermission);
      }

      for (const objectPermission of objectPermissions) {
        addFlatEntity(
          flatEntityMaps.flatObjectPermissionMaps,
          objectPermission,
        );
      }

      for (const rule of rules) {
        addFlatEntity(flatEntityMaps.flatRowLevelPermissionRuleMaps, rule);
      }

      for (const predicateGroup of linkedPredicateGroups) {
        addFlatEntity(
          flatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
          predicateGroup,
        );
      }

      for (const predicate of linkedPredicates) {
        addFlatEntity(
          flatEntityMaps.flatRowLevelPermissionPredicateMaps,
          predicate,
        );
      }
    }

    const applicationRoleUniversalIdentifiers = new Set(
      manifest.roles.map(({ universalIdentifier }) => universalIdentifier),
    );
    let nextInboxChannelPosition =
      Math.max(
        -1,
        ...Object.values(
          existingAllFlatEntityMaps.flatAgentChatChannelMaps
            .byUniversalIdentifier,
        )
          .filter(isDefined)
          .map(({ position }) => position),
      ) + 1;

    for (const inboxChannelManifest of manifest.inboxChannels ?? []) {
      const existingPosition =
        existingAllFlatEntityMaps.flatAgentChatChannelMaps
          .byUniversalIdentifier[inboxChannelManifest.universalIdentifier]
          ?.position;

      addFlatEntity(
        flatEntityMaps.flatAgentChatChannelMaps,
        fromInboxChannelManifestToUniversalFlatInboxChannel({
          inboxChannelManifest,
          position: existingPosition ?? nextInboxChannelPosition++,
          ...conversionContext,
        }),
      );

      for (const roleUniversalIdentifier of inboxChannelManifest.roleUniversalIdentifiers ??
        []) {
        // Workspace roles get channel access in Settings, which keeps it the workspace's to give
        if (!applicationRoleUniversalIdentifiers.has(roleUniversalIdentifier)) {
          throw new ApplicationException(
            `Inbox channel "${inboxChannelManifest.universalIdentifier}" is open to role "${roleUniversalIdentifier}", which this application does not define`,
            ApplicationExceptionCode.INVALID_INPUT,
          );
        }

        addFlatEntity(
          flatEntityMaps.flatAgentChatChannelRoleMaps,
          fromInboxChannelRoleToUniversalFlatInboxChannelRole({
            inboxChannelUniversalIdentifier:
              inboxChannelManifest.universalIdentifier,
            roleUniversalIdentifier,
            ...conversionContext,
          }),
        );
      }
    }

    addFlatEntities(
      flatEntityMaps.flatSkillMaps,
      manifest.skills,
      (skillManifest) =>
        fromSkillManifestToUniversalFlatSkill({
          skillManifest,
          ...conversionContext,
        }),
    );

    for (const agentManifest of manifest.agents ?? []) {
      addFlatEntity(
        flatEntityMaps.flatAgentMaps,
        fromAgentManifestToUniversalFlatAgent({
          agentManifest,
          ...conversionContext,
        }),
      );

      if (isDefined(agentManifest.roleUniversalIdentifier)) {
        addFlatEntity(
          flatEntityMaps.flatRoleTargetMaps,
          fromAgentManifestToUniversalFlatRoleTarget({
            agentUniversalIdentifier: agentManifest.universalIdentifier,
            roleUniversalIdentifier: agentManifest.roleUniversalIdentifier,
            ...conversionContext,
          }),
        );
      }
    }

    for (const viewManifest of manifest.views ?? []) {
      addFlatEntity(
        flatEntityMaps.flatViewMaps,
        fromViewManifestToUniversalFlatView({
          viewManifest,
          ...conversionContext,
        }),
      );

      addFlatEntities(
        flatEntityMaps.flatViewFieldGroupMaps,
        viewManifest.fieldGroups,
        (viewFieldGroupManifest) =>
          fromViewFieldGroupManifestToUniversalFlatViewFieldGroup({
            viewFieldGroupManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            ...conversionContext,
          }),
      );

      const viewConditionalAvailabilityFields =
        listConditionalAvailabilityFields({
          lookup: databaseEventTriggerManifestLookup,
          objectUniversalIdentifier: viewManifest.objectUniversalIdentifier,
        });

      addFlatEntities(
        flatEntityMaps.flatViewFieldMaps,
        viewManifest.fields,
        (viewFieldManifest) =>
          fromViewFieldManifestToUniversalFlatViewField({
            viewFieldManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            conditionalAvailabilityFields: viewConditionalAvailabilityFields,
            ...conversionContext,
          }),
      );

      addFlatEntities(
        flatEntityMaps.flatViewFilterGroupMaps,
        viewManifest.filterGroups,
        (viewFilterGroupManifest) =>
          fromViewFilterGroupManifestToUniversalFlatViewFilterGroup({
            viewFilterGroupManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            ...conversionContext,
          }),
      );

      addFlatEntities(
        flatEntityMaps.flatViewFilterMaps,
        viewManifest.filters,
        (viewFilterManifest) =>
          fromViewFilterManifestToUniversalFlatViewFilter({
            viewFilterManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            ...conversionContext,
          }),
      );

      // Deactivating an option deletes its groups, so a sync must not bring its column back.
      const inactiveOptionValues = findInactiveFieldMetadataOptionValues({
        fieldMetadataUniversalIdentifier:
          viewManifest.mainGroupByFieldMetadataUniversalIdentifier,
        existingFlatFieldMetadataOptionMaps:
          existingAllFlatEntityMaps.flatFieldMetadataOptionMaps,
        incomingFlatFieldMetadataOptionMaps:
          flatEntityMaps.flatFieldMetadataOptionMaps,
      });

      for (const viewGroupManifest of viewManifest.groups ?? []) {
        if (inactiveOptionValues.has(viewGroupManifest.fieldValue)) {
          continue;
        }

        addFlatEntity(
          flatEntityMaps.flatViewGroupMaps,
          fromViewGroupManifestToUniversalFlatViewGroup({
            viewGroupManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            ...conversionContext,
          }),
        );
      }

      addFlatEntities(
        flatEntityMaps.flatViewSortMaps,
        viewManifest.sorts,
        (viewSortManifest) =>
          fromViewSortManifestToUniversalFlatViewSort({
            viewSortManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            ...conversionContext,
          }),
      );
    }

    addFlatEntities(
      flatEntityMaps.flatViewFieldMaps,
      manifest.viewFields,
      (standaloneViewFieldManifest) =>
        fromViewFieldManifestToUniversalFlatViewField({
          viewFieldManifest: standaloneViewFieldManifest,
          viewUniversalIdentifier:
            standaloneViewFieldManifest.viewUniversalIdentifier,
          conditionalAvailabilityFields: listConditionalAvailabilityFields({
            lookup: databaseEventTriggerManifestLookup,
            objectUniversalIdentifier:
              findConditionalAvailabilityObjectUniversalIdentifier({
                parent: {
                  type: 'view',
                  universalIdentifier:
                    standaloneViewFieldManifest.viewUniversalIdentifier,
                },
                allFlatEntityMapsList,
              }),
          }),
          ...conversionContext,
        }),
    );

    addFlatEntities(
      flatEntityMaps.flatNavigationMenuItemMaps,
      manifest.navigationMenuItems,
      (navigationMenuItemManifest) =>
        fromNavigationMenuItemManifestToUniversalFlatNavigationMenuItem({
          navigationMenuItemManifest,
          ...conversionContext,
        }),
    );

    for (const pageLayoutManifest of manifest.pageLayouts ?? []) {
      addFlatEntity(
        flatEntityMaps.flatPageLayoutMaps,
        fromPageLayoutManifestToUniversalFlatPageLayout({
          pageLayoutManifest,
          ...conversionContext,
        }),
      );

      for (const pageLayoutTabManifest of pageLayoutManifest.tabs ?? []) {
        this.addPageLayoutTab({
          pageLayoutTabManifest,
          pageLayoutUniversalIdentifier: pageLayoutManifest.universalIdentifier,
          pageLayoutType: pageLayoutManifest.type,
          conditionalAvailabilityFields: listConditionalAvailabilityFields({
            lookup: databaseEventTriggerManifestLookup,
            objectUniversalIdentifier:
              pageLayoutManifest.objectUniversalIdentifier,
          }),
          conversionContext,
          flatEntityMaps,
        });
      }
    }

    for (const pageLayoutTabManifest of manifest.pageLayoutTabs ?? []) {
      if (!isDefined(pageLayoutTabManifest.pageLayoutUniversalIdentifier)) {
        throw new Error(
          `Top-level pageLayoutTab "${pageLayoutTabManifest.universalIdentifier}" is missing required pageLayoutUniversalIdentifier`,
        );
      }

      const referencedPageLayoutManifest = manifest.pageLayouts?.find(
        (pageLayoutManifest) =>
          pageLayoutManifest.universalIdentifier ===
          pageLayoutTabManifest.pageLayoutUniversalIdentifier,
      );

      this.addPageLayoutTab({
        pageLayoutTabManifest,
        pageLayoutUniversalIdentifier:
          pageLayoutTabManifest.pageLayoutUniversalIdentifier,
        pageLayoutType: referencedPageLayoutManifest?.type,
        conditionalAvailabilityFields: listConditionalAvailabilityFields({
          lookup: databaseEventTriggerManifestLookup,
          objectUniversalIdentifier:
            findConditionalAvailabilityObjectUniversalIdentifier({
              parent: {
                type: 'pageLayout',
                universalIdentifier:
                  pageLayoutTabManifest.pageLayoutUniversalIdentifier,
              },
              allFlatEntityMapsList,
            }),
        }),
        conversionContext,
        flatEntityMaps,
      });
    }

    for (const pageLayoutWidgetManifest of manifest.pageLayoutWidgets ?? []) {
      if (
        !isDefined(pageLayoutWidgetManifest.pageLayoutTabUniversalIdentifier)
      ) {
        throw new Error(
          `Top-level pageLayoutWidget "${pageLayoutWidgetManifest.universalIdentifier}" is missing required pageLayoutTabUniversalIdentifier`,
        );
      }

      addFlatEntity(
        flatEntityMaps.flatPageLayoutWidgetMaps,
        fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
          pageLayoutWidgetManifest,
          pageLayoutTabUniversalIdentifier:
            pageLayoutWidgetManifest.pageLayoutTabUniversalIdentifier,
          conditionalAvailabilityFields: listConditionalAvailabilityFields({
            lookup: databaseEventTriggerManifestLookup,
            objectUniversalIdentifier:
              findConditionalAvailabilityObjectUniversalIdentifier({
                parent: {
                  type: 'pageLayoutTab',
                  universalIdentifier:
                    pageLayoutWidgetManifest.pageLayoutTabUniversalIdentifier,
                },
                allFlatEntityMapsList,
              }),
          }),
          ...conversionContext,
        }),
      );
    }

    for (const [key, applicationVariableManifest] of Object.entries(
      manifest.application.applicationVariables ?? {},
    )) {
      const type = applicationVariableManifest.type ?? FieldMetadataType.TEXT;
      const isSecret = applicationVariableManifest.isSecret;

      const defaultValue =
        !isSecret &&
        'value' in applicationVariableManifest &&
        isDefined(applicationVariableManifest.value)
          ? serializeApplicationVariableValue(
              applicationVariableManifest.value,
              type,
            )
          : null;

      addFlatEntity(
        flatEntityMaps.flatApplicationVariableMaps,
        fromApplicationVariableManifestToUniversalFlatApplicationVariable({
          key,
          universalIdentifier: applicationVariableManifest.universalIdentifier,
          defaultValue,
          description: applicationVariableManifest.description,
          label: applicationVariableManifest.label,
          isSecret,
          isDeprecated: applicationVariableManifest.isDeprecated,
          isRequired: applicationVariableManifest.isRequired,
          type,
          options: applicationVariableManifest.options,
          scope: applicationVariableManifest.scope,
          ...conversionContext,
        }),
      );
    }

    for (const commandMenuItemManifest of manifest.commandMenuItems ?? []) {
      if (
        !isDefined(commandMenuItemManifest.frontComponentUniversalIdentifier)
      ) {
        throw new Error(
          `Top-level commandMenuItem "${commandMenuItemManifest.universalIdentifier}" is missing required frontComponentUniversalIdentifier`,
        );
      }

      addFlatEntity(
        flatEntityMaps.flatCommandMenuItemMaps,
        fromCommandMenuItemManifestToUniversalFlatCommandMenuItem({
          commandMenuItemManifest,
          ...conversionContext,
        }),
      );
    }

    addFlatEntities(
      flatEntityMaps.flatTimelineActivityTypeMaps,
      manifest.timelineActivityTypes,
      (timelineActivityTypeManifest) =>
        fromTimelineActivityTypeManifestToUniversalFlatTimelineActivityType({
          timelineActivityTypeManifest,
          ...conversionContext,
        }),
    );

    const settingsMenuItemManifests = [
      ...(manifest.settingsMenuItems ?? []),
      ...getLegacySettingsMenuItemManifests(manifest),
    ];

    addFlatEntities(
      flatEntityMaps.flatSettingsMenuItemMaps,
      settingsMenuItemManifests,
      (settingsMenuItemManifest) =>
        fromSettingsMenuItemManifestToUniversalFlatSettingsMenuItem({
          settingsMenuItemManifest,
          ...conversionContext,
        }),
    );

    setFormulaFieldTreesThroughMutation({
      existingFlatFieldMetadataMaps:
        existingAllFlatEntityMaps.flatFieldMetadataMaps,
      universalFlatFieldMetadataMapsToMutate:
        flatEntityMaps.flatFieldMetadataMaps,
    });

    return flatEntityMaps;
  }

  private addFieldMetadataAndOptions({
    universalFlatFieldMetadata,
    conversionContext,
    flatEntityMaps,
  }: {
    universalFlatFieldMetadata: UniversalFlatFieldMetadata;
    conversionContext: ConversionContext;
    flatEntityMaps: AllFlatEntityMaps;
  }): void {
    addFlatEntity(
      flatEntityMaps.flatFieldMetadataMaps,
      universalFlatFieldMetadata,
    );

    for (const universalFlatFieldMetadataOption of buildUniversalFlatFieldMetadataOptionsForField(
      {
        universalFlatFieldMetadata,
        ...conversionContext,
      },
    )) {
      if (
        isDefined(
          flatEntityMaps.flatFieldMetadataOptionMaps.byUniversalIdentifier[
            universalFlatFieldMetadataOption.universalIdentifier
          ],
        )
      ) {
        throw new ApplicationException(
          `Option id ${universalFlatFieldMetadataOption.universalIdentifier} of field ${universalFlatFieldMetadata.name} is already used by another option`,
          ApplicationExceptionCode.INVALID_INPUT,
        );
      }

      addFlatEntity(
        flatEntityMaps.flatFieldMetadataOptionMaps,
        universalFlatFieldMetadataOption,
      );
    }
  }

  private addPageLayoutTab({
    pageLayoutTabManifest,
    pageLayoutUniversalIdentifier,
    pageLayoutType,
    conditionalAvailabilityFields,
    conversionContext,
    flatEntityMaps,
  }: {
    pageLayoutTabManifest: PageLayoutTabManifest;
    pageLayoutUniversalIdentifier: string;
    pageLayoutType: PageLayoutManifest['type'] | undefined;
    conditionalAvailabilityFields: ExpressionFieldDescriptor[] | undefined;
    conversionContext: ConversionContext;
    flatEntityMaps: AllFlatEntityMaps;
  }): void {
    const result = normalizePageLayoutTabManifest({
      pageLayoutTabManifest,
      pageLayoutType,
    });

    if (result.status === 'fail') {
      throw new ApplicationException(
        result.errors.join('\n'),
        ApplicationExceptionCode.INVALID_INPUT,
      );
    }

    const { pageLayoutTab } = result;

    addFlatEntity(
      flatEntityMaps.flatPageLayoutTabMaps,
      fromPageLayoutTabManifestToUniversalFlatPageLayoutTab({
        pageLayoutTabManifest: pageLayoutTab,
        pageLayoutUniversalIdentifier,
        conditionalAvailabilityFields,
        ...conversionContext,
      }),
    );

    addFlatEntities(
      flatEntityMaps.flatPageLayoutWidgetMaps,
      pageLayoutTab.widgets,
      (pageLayoutWidgetManifest) =>
        fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
          pageLayoutWidgetManifest,
          pageLayoutTabUniversalIdentifier: pageLayoutTab.universalIdentifier,
          conditionalAvailabilityFields,
          ...conversionContext,
        }),
    );
  }
}
