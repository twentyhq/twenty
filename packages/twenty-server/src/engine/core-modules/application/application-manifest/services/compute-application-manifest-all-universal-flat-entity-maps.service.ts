import { buildUniversalFlatFieldMetadataOptionsForField } from 'src/engine/metadata-modules/flat-field-metadata-option/utils/build-universal-flat-field-metadata-options-for-field.util';
import { Injectable } from '@nestjs/common';

import {
  type Manifest,
  type PageLayoutManifest,
  type PageLayoutTabManifest,
  normalizePageLayoutTabManifest,
  getDeclaredLegacyRoleRecordsPermissionsKeys,
  isAppEventTriggerManifestSettings,
  inboxChannelPermissionSchema,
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
import { assertAppEventIsDeclaredOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/assert-app-event-is-declared-or-throw.util';
import { buildDatabaseEventTriggerManifestLookup } from 'src/engine/core-modules/application/application-manifest/utils/build-database-event-trigger-manifest-lookup.util';
import { resolveAgentTriggerManifestsOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/resolve-agent-trigger-manifests-or-throw.util';
import { resolveDatabaseEventTriggerManifestSettingsOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/resolve-database-event-trigger-manifest-settings-or-throw.util';
import { fromAgentManifestToUniversalFlatAgent } from 'src/engine/core-modules/application/utils/from-agent-manifest-to-universal-flat-agent.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type UniversalFlatFieldMetadata } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-field-metadata.type';
import { fromApplicationPermissionGrantToUniversalFlatRoleApplication } from 'src/engine/metadata-modules/flat-role-application/utils/from-application-permission-grant-to-universal-flat-role-application.util';
import { addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/utils/add-universal-flat-entity-to-universal-flat-entity-maps-through-mutation-or-throw.util';

const CONNECTION_FLOW_HOOKS = new Set([
  'identifyAccount',
  'authorize',
  'callback',
]);

@Injectable()
export class ComputeApplicationManifestAllUniversalFlatEntityMapsService {
  compute({
    manifest,
    ownerFlatApplication,
    fromAllFlatEntityMaps,
    existingAllFlatEntityMaps,
    now,
  }: {
    manifest: Manifest;
    ownerFlatApplication: FlatApplication;
    fromAllFlatEntityMaps: AllFlatEntityMaps;
    // Triggers can listen on any object of the workspace, not only the app's own
    existingAllFlatEntityMaps: AllFlatEntityMaps;
    now: string;
  }): AllFlatEntityMaps {
    const allUniversalFlatEntityMaps = createEmptyAllFlatEntityMaps();

    const {
      universalIdentifier: applicationUniversalIdentifier,
      sourceType: applicationSourceType,
    } = ownerFlatApplication;

    for (const objectManifest of manifest.objects) {
      const flatObjectMetadata =
        fromObjectManifestToUniversalFlatObjectMetadata({
          objectManifest,
          applicationUniversalIdentifier,
          now,
        });

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: flatObjectMetadata,
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatObjectMetadataMaps,
      });

      for (const fieldManifest of objectManifest.fields) {
        const enrichedFieldManifest = {
          ...fieldManifest,
          objectUniversalIdentifier: objectManifest.universalIdentifier,
        };

        const flatFieldMetadata = fromFieldManifestToUniversalFlatFieldMetadata(
          {
            fieldManifest: enrichedFieldManifest,
            applicationUniversalIdentifier,
            now,
            objectLabelIdentifierFieldMetadataUniversalIdentifier:
              objectManifest.labelIdentifierFieldMetadataUniversalIdentifier,
            objectIsSearchable: flatObjectMetadata.isSearchable,
          },
        );

        this.addFieldMetadataAndOptions({
          universalFlatFieldMetadata: flatFieldMetadata,
          applicationUniversalIdentifier,
          now,
          allUniversalFlatEntityMaps,
        });
      }
    }

    for (const fieldManifest of manifest.fields) {
      const flatFieldMetadata = fromFieldManifestToUniversalFlatFieldMetadata({
        fieldManifest: fieldManifest,
        applicationUniversalIdentifier,
        now,
        objectLabelIdentifierFieldMetadataUniversalIdentifier:
          allUniversalFlatEntityMaps.flatObjectMetadataMaps
            .byUniversalIdentifier[fieldManifest.objectUniversalIdentifier]
            ?.labelIdentifierFieldMetadataUniversalIdentifier,
        objectIsSearchable:
          allUniversalFlatEntityMaps.flatObjectMetadataMaps
            .byUniversalIdentifier[fieldManifest.objectUniversalIdentifier]
            ?.isSearchable,
        existingObjectApplicationUniversalIdentifier:
          existingAllFlatEntityMaps.flatObjectMetadataMaps
            .byUniversalIdentifier[fieldManifest.objectUniversalIdentifier]
            ?.applicationUniversalIdentifier,
      });

      this.addFieldMetadataAndOptions({
        universalFlatFieldMetadata: flatFieldMetadata,
        applicationUniversalIdentifier,
        now,
        allUniversalFlatEntityMaps,
      });
    }

    const indexCountByObjectUniversalIdentifier = new Map<string, number>();
    const fieldsByObjectUniversalIdentifier = new Map<
      string,
      UniversalFlatFieldMetadata[]
    >();

    for (const flatField of Object.values(
      allUniversalFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier,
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
        allUniversalFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier[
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

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromIndexManifestToUniversalFlatIndex({
          indexManifest,
          flatObjectMetadata,
          objectFlatFieldMetadatas:
            fieldsByObjectUniversalIdentifier.get(
              flatObjectMetadata.universalIdentifier,
            ) ?? [],
          applicationUniversalIdentifier,
          now,
        }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatIndexMaps,
      });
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
        manifestFlatEntityMaps: allUniversalFlatEntityMaps,
        existingFlatEntityMaps: existingAllFlatEntityMaps,
      });

    const allFlatEntityMapsList = [
      allUniversalFlatEntityMaps,
      existingAllFlatEntityMaps,
    ];

    const applicationEventUniversalIdentifiers = new Set(
      (manifest.events ?? []).map(
        (eventManifest) => eventManifest.universalIdentifier,
      ),
    );

    for (const logicFunctionManifest of manifest.logicFunctions) {
      // TODO: remove with the legacy databaseEventTriggerSettings / DATABASE_EVENT manifest form
      const eventTriggerSettings =
        logicFunctionManifest.eventTriggerSettings ??
        logicFunctionManifest.databaseEventTriggerSettings;

      if (
        isDefined(eventTriggerSettings) &&
        isAppEventTriggerManifestSettings(eventTriggerSettings)
      ) {
        assertAppEventIsDeclaredOrThrow({
          settings: eventTriggerSettings,
          declaredEventUniversalIdentifiers:
            applicationEventUniversalIdentifiers,
          subject: `Logic function ${logicFunctionManifest.name ?? logicFunctionManifest.universalIdentifier}`,
        });
      }

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromLogicFunctionManifestToUniversalFlatLogicFunction({
            logicFunctionManifest:
              isDefined(eventTriggerSettings) &&
              !isAppEventTriggerManifestSettings(eventTriggerSettings)
                ? {
                    ...logicFunctionManifest,
                    eventTriggerSettings: undefined,
                    databaseEventTriggerSettings:
                      resolveDatabaseEventTriggerManifestSettingsOrThrow({
                        settings: eventTriggerSettings,
                        lookup: databaseEventTriggerManifestLookup,
                        subject: `Logic function ${logicFunctionManifest.name ?? logicFunctionManifest.universalIdentifier}`,
                      }),
                  }
                : logicFunctionManifest,
            applicationUniversalIdentifier,
            applicationSourceType,
            existingFlatLogicFunctionMaps:
              fromAllFlatEntityMaps.flatLogicFunctionMaps,
            connectionFlowLogicFunctionUniversalIdentifiers,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatLogicFunctionMaps,
      });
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

    for (const frontComponentManifest of manifest.frontComponents) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromFrontComponentManifestToUniversalFlatFrontComponent({
            frontComponentManifest,
            applicationUniversalIdentifier,
            isSettingsFrontComponent:
              settingsFrontComponentUniversalIdentifiers.has(
                frontComponentManifest.universalIdentifier,
              ),
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatFrontComponentMaps,
      });
    }

    for (const connectionProviderManifest of manifest.connectionProviders ??
      []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromConnectionProviderManifestToUniversalFlatConnectionProvider({
            connectionProviderManifest,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatConnectionProviderMaps,
      });
    }

    for (const messagingProviderManifest of manifest.messagingProviders ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromMessagingProviderManifestToUniversalFlatMessagingProviderOrThrow({
            messagingProviderManifest,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatMessagingProviderMaps,
      });
    }

    for (const mcpServerManifest of manifest.mcpServers ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromMcpServerManifestToUniversalFlatMcpServer({
          mcpServerManifest,
          applicationUniversalIdentifier,
          now,
        }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatMcpServerMaps,
      });
    }

    for (const relatedRecordPathManifest of manifest.relatedRecordPaths ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromRelatedRecordPathManifestToUniversalFlatRelatedRecordPath({
            relatedRecordPathManifest,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatRelatedRecordPathMaps,
      });
    }

    for (const eventManifest of manifest.events ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromEventManifestToUniversalFlatEventMetadata({
          eventManifest,
          applicationUniversalIdentifier,
          now,
        }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatEventMetadataMaps,
      });
    }

    for (const permissionFlagManifest of manifest.permissionFlags ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromPermissionFlagManifestToUniversalFlatPermissionFlag({
            permissionFlagManifest,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatPermissionFlagMaps,
      });
    }

    // Standard objects are not in the manifest, so the workspace ones come first
    const objectDefaultsByUniversalIdentifier = {
      ...existingAllFlatEntityMaps.flatObjectMetadataMaps.byUniversalIdentifier,
      ...allUniversalFlatEntityMaps.flatObjectMetadataMaps
        .byUniversalIdentifier,
    };

    for (const role of manifest.roles) {
      const channelAccess = inboxChannelPermissionSchema.safeParse(role);

      if (!channelAccess.success) {
        throw new ApplicationException(
          `Role "${role.universalIdentifier}" has invalid inbox channel permissions. ${channelAccess.error.message}`,
          ApplicationExceptionCode.INVALID_INPUT,
        );
      }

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
        applicationUniversalIdentifier,
        now,
      });

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: universalFlatRole,
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatRoleMaps,
      });

      for (const permissionFlagUniversalIdentifier of roleManifest.permissionFlagUniversalIdentifiers ??
        []) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity:
            fromPermissionFlagToUniversalFlatRolePermissionFlag({
              permissionFlagUniversalIdentifier,
              roleUniversalIdentifier: roleManifest.universalIdentifier,
              applicationUniversalIdentifier,
              now,
            }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatRolePermissionFlagMaps,
        });
      }

      for (const applicationPermissionGrant of roleManifest.applicationPermissions ??
        []) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity:
            fromApplicationPermissionGrantToUniversalFlatRoleApplication({
              applicationPermissionGrant,
              roleUniversalIdentifier: roleManifest.universalIdentifier,
              applicationUniversalIdentifier,
              now,
            }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatRoleApplicationMaps,
        });
      }

      const {
        objectPermissions,
        fieldPermissions,
        rules,
        predicateGroups: linkedPredicateGroups,
        predicates: linkedPredicates,
      } = fromRoleManifestToUniversalFlatRecordsPermissionsOrThrow({
        roleManifest,
        applicationUniversalIdentifier,
        now,
      });

      for (const fieldPermission of fieldPermissions) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: fieldPermission,
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatFieldPermissionMaps,
        });
      }

      for (const objectPermission of objectPermissions) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: objectPermission,
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatObjectPermissionMaps,
        });
      }

      for (const rule of rules) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: rule,
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatRowLevelPermissionRuleMaps,
        });
      }

      for (const linkedPredicateGroup of linkedPredicateGroups) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: linkedPredicateGroup,
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatRowLevelPermissionPredicateGroupMaps,
        });
      }

      for (const linkedPredicate of linkedPredicates) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: linkedPredicate,
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatRowLevelPermissionPredicateMaps,
        });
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

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromInboxChannelManifestToUniversalFlatInboxChannel({
            inboxChannelManifest,
            position: existingPosition ?? nextInboxChannelPosition++,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatAgentChatChannelMaps,
      });

      for (const roleUniversalIdentifier of inboxChannelManifest.roleUniversalIdentifiers ??
        []) {
        // Workspace roles get channel access in Settings, which keeps it the workspace's to give
        if (!applicationRoleUniversalIdentifiers.has(roleUniversalIdentifier)) {
          throw new ApplicationException(
            `Inbox channel "${inboxChannelManifest.universalIdentifier}" is open to role "${roleUniversalIdentifier}", which this application does not define`,
            ApplicationExceptionCode.INVALID_INPUT,
          );
        }

        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity:
            fromInboxChannelRoleToUniversalFlatInboxChannelRole({
              inboxChannelUniversalIdentifier:
                inboxChannelManifest.universalIdentifier,
              roleUniversalIdentifier,
              applicationUniversalIdentifier,
              now,
            }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatAgentChatChannelRoleMaps,
        });
      }
    }

    for (const skillManifest of manifest.skills ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromSkillManifestToUniversalFlatSkill({
          skillManifest,
          applicationUniversalIdentifier,
          now,
        }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatSkillMaps,
      });
    }

    for (const agentManifest of manifest.agents ?? []) {
      for (const trigger of agentManifest.triggers ?? []) {
        if (
          trigger.type !== 'CRON' &&
          isAppEventTriggerManifestSettings(trigger.settings)
        ) {
          assertAppEventIsDeclaredOrThrow({
            settings: trigger.settings,
            declaredEventUniversalIdentifiers:
              applicationEventUniversalIdentifiers,
            subject: `Agent ${agentManifest.name}`,
          });
        }
      }

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromAgentManifestToUniversalFlatAgent({
          agentManifest: {
            ...agentManifest,
            triggers: resolveAgentTriggerManifestsOrThrow({
              agentManifest,
              lookup: databaseEventTriggerManifestLookup,
            }),
          },
          applicationUniversalIdentifier,
          now,
        }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatAgentMaps,
      });

      if (isDefined(agentManifest.roleUniversalIdentifier)) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: fromAgentManifestToUniversalFlatRoleTarget({
            agentUniversalIdentifier: agentManifest.universalIdentifier,
            roleUniversalIdentifier: agentManifest.roleUniversalIdentifier,
            applicationUniversalIdentifier,
            now,
          }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatRoleTargetMaps,
        });
      }
    }

    for (const viewManifest of manifest.views ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromViewManifestToUniversalFlatView({
          viewManifest,
          applicationUniversalIdentifier,
          now,
        }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatViewMaps,
      });

      for (const viewFieldGroupManifest of viewManifest.fieldGroups ?? []) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity:
            fromViewFieldGroupManifestToUniversalFlatViewFieldGroup({
              viewFieldGroupManifest,
              viewUniversalIdentifier: viewManifest.universalIdentifier,
              applicationUniversalIdentifier,
              now,
            }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatViewFieldGroupMaps,
        });
      }

      const viewConditionalAvailabilityFields =
        listConditionalAvailabilityFields({
          lookup: databaseEventTriggerManifestLookup,
          objectUniversalIdentifier: viewManifest.objectUniversalIdentifier,
        });

      for (const viewFieldManifest of viewManifest.fields ?? []) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: fromViewFieldManifestToUniversalFlatViewField({
            viewFieldManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            conditionalAvailabilityFields: viewConditionalAvailabilityFields,
            applicationUniversalIdentifier,
            now,
          }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatViewFieldMaps,
        });
      }

      for (const viewFilterGroupManifest of viewManifest.filterGroups ?? []) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity:
            fromViewFilterGroupManifestToUniversalFlatViewFilterGroup({
              viewFilterGroupManifest,
              viewUniversalIdentifier: viewManifest.universalIdentifier,
              applicationUniversalIdentifier,
              now,
            }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatViewFilterGroupMaps,
        });
      }

      for (const viewFilterManifest of viewManifest.filters ?? []) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: fromViewFilterManifestToUniversalFlatViewFilter({
            viewFilterManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            applicationUniversalIdentifier,
            now,
          }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatViewFilterMaps,
        });
      }

      // Deactivating an option deletes its groups, so a sync must not bring its column back.
      const inactiveOptionValues = findInactiveFieldMetadataOptionValues({
        fieldMetadataUniversalIdentifier:
          viewManifest.mainGroupByFieldMetadataUniversalIdentifier,
        existingFlatFieldMetadataOptionMaps:
          existingAllFlatEntityMaps.flatFieldMetadataOptionMaps,
        incomingFlatFieldMetadataOptionMaps:
          allUniversalFlatEntityMaps.flatFieldMetadataOptionMaps,
      });

      for (const viewGroupManifest of viewManifest.groups ?? []) {
        if (inactiveOptionValues.has(viewGroupManifest.fieldValue)) {
          continue;
        }

        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: fromViewGroupManifestToUniversalFlatViewGroup({
            viewGroupManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            applicationUniversalIdentifier,
            now,
          }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatViewGroupMaps,
        });
      }

      for (const viewSortManifest of viewManifest.sorts ?? []) {
        addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
          universalFlatEntity: fromViewSortManifestToUniversalFlatViewSort({
            viewSortManifest,
            viewUniversalIdentifier: viewManifest.universalIdentifier,
            applicationUniversalIdentifier,
            now,
          }),
          universalFlatEntityMapsToMutate:
            allUniversalFlatEntityMaps.flatViewSortMaps,
        });
      }
    }

    for (const standaloneViewFieldManifest of manifest.viewFields ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromViewFieldManifestToUniversalFlatViewField({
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
          applicationUniversalIdentifier,
          now,
        }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatViewFieldMaps,
      });
    }

    for (const navigationMenuItemManifest of manifest.navigationMenuItems ??
      []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromNavigationMenuItemManifestToUniversalFlatNavigationMenuItem({
            navigationMenuItemManifest,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatNavigationMenuItemMaps,
      });
    }

    for (const pageLayoutManifest of manifest.pageLayouts ?? []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: fromPageLayoutManifestToUniversalFlatPageLayout({
          pageLayoutManifest,
          applicationUniversalIdentifier,
          now,
        }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatPageLayoutMaps,
      });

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
          applicationUniversalIdentifier,
          now,
          allUniversalFlatEntityMaps,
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
        applicationUniversalIdentifier,
        now,
        allUniversalFlatEntityMaps,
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

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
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
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatPageLayoutWidgetMaps,
      });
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

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromApplicationVariableManifestToUniversalFlatApplicationVariable({
            key,
            universalIdentifier:
              applicationVariableManifest.universalIdentifier,
            defaultValue,
            description: applicationVariableManifest.description,
            label: applicationVariableManifest.label,
            isSecret,
            isDeprecated: applicationVariableManifest.isDeprecated,
            isRequired: applicationVariableManifest.isRequired,
            type,
            options: applicationVariableManifest.options,
            scope: applicationVariableManifest.scope,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatApplicationVariableMaps,
      });
    }

    for (const commandMenuItemManifest of manifest.commandMenuItems ?? []) {
      if (
        !isDefined(commandMenuItemManifest.frontComponentUniversalIdentifier)
      ) {
        throw new Error(
          `Top-level commandMenuItem "${commandMenuItemManifest.universalIdentifier}" is missing required frontComponentUniversalIdentifier`,
        );
      }

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromCommandMenuItemManifestToUniversalFlatCommandMenuItem({
            commandMenuItemManifest,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatCommandMenuItemMaps,
      });
    }

    for (const timelineActivityTypeManifest of manifest.timelineActivityTypes ??
      []) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromTimelineActivityTypeManifestToUniversalFlatTimelineActivityType({
            timelineActivityTypeManifest,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatTimelineActivityTypeMaps,
      });
    }

    const settingsMenuItemManifests = [
      ...(manifest.settingsMenuItems ?? []),
      ...getLegacySettingsMenuItemManifests(manifest),
    ];

    for (const settingsMenuItemManifest of settingsMenuItemManifests) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromSettingsMenuItemManifestToUniversalFlatSettingsMenuItem({
            settingsMenuItemManifest,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatSettingsMenuItemMaps,
      });
    }

    setFormulaFieldTreesThroughMutation({
      existingFlatFieldMetadataMaps:
        existingAllFlatEntityMaps.flatFieldMetadataMaps,
      universalFlatFieldMetadataMapsToMutate:
        allUniversalFlatEntityMaps.flatFieldMetadataMaps,
    });

    return allUniversalFlatEntityMaps;
  }

  private addFieldMetadataAndOptions({
    universalFlatFieldMetadata,
    applicationUniversalIdentifier,
    now,
    allUniversalFlatEntityMaps,
  }: {
    universalFlatFieldMetadata: UniversalFlatFieldMetadata;
    applicationUniversalIdentifier: string;
    now: string;
    allUniversalFlatEntityMaps: AllFlatEntityMaps;
  }): void {
    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity: universalFlatFieldMetadata,
      universalFlatEntityMapsToMutate:
        allUniversalFlatEntityMaps.flatFieldMetadataMaps,
    });

    for (const universalFlatFieldMetadataOption of buildUniversalFlatFieldMetadataOptionsForField(
      {
        universalFlatFieldMetadata,
        applicationUniversalIdentifier,
        now,
      },
    )) {
      if (
        isDefined(
          allUniversalFlatEntityMaps.flatFieldMetadataOptionMaps
            .byUniversalIdentifier[
            universalFlatFieldMetadataOption.universalIdentifier
          ],
        )
      ) {
        throw new ApplicationException(
          `Option id ${universalFlatFieldMetadataOption.universalIdentifier} of field ${universalFlatFieldMetadata.name} is already used by another option`,
          ApplicationExceptionCode.INVALID_INPUT,
        );
      }

      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity: universalFlatFieldMetadataOption,
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatFieldMetadataOptionMaps,
      });
    }
  }

  private addPageLayoutTab({
    pageLayoutTabManifest,
    pageLayoutUniversalIdentifier,
    pageLayoutType,
    conditionalAvailabilityFields,
    applicationUniversalIdentifier,
    now,
    allUniversalFlatEntityMaps,
  }: {
    pageLayoutTabManifest: PageLayoutTabManifest;
    pageLayoutUniversalIdentifier: string;
    pageLayoutType: PageLayoutManifest['type'] | undefined;
    conditionalAvailabilityFields: ExpressionFieldDescriptor[] | undefined;
    applicationUniversalIdentifier: string;
    now: string;
    allUniversalFlatEntityMaps: AllFlatEntityMaps;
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

    addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
      universalFlatEntity:
        fromPageLayoutTabManifestToUniversalFlatPageLayoutTab({
          pageLayoutTabManifest: pageLayoutTab,
          pageLayoutUniversalIdentifier,
          conditionalAvailabilityFields,
          applicationUniversalIdentifier,
          now,
        }),
      universalFlatEntityMapsToMutate:
        allUniversalFlatEntityMaps.flatPageLayoutTabMaps,
    });

    for (const pageLayoutWidgetManifest of pageLayoutTab.widgets) {
      addUniversalFlatEntityToUniversalFlatEntityMapsThroughMutationOrThrow({
        universalFlatEntity:
          fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget({
            pageLayoutWidgetManifest,
            pageLayoutTabUniversalIdentifier: pageLayoutTab.universalIdentifier,
            conditionalAvailabilityFields,
            applicationUniversalIdentifier,
            now,
          }),
        universalFlatEntityMapsToMutate:
          allUniversalFlatEntityMaps.flatPageLayoutWidgetMaps,
      });
    }
  }
}
