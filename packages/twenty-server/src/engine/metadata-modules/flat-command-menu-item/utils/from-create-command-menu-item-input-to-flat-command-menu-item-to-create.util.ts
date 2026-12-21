import { isDefined } from 'twenty-shared/utils';
import { v7 } from 'uuid';

import { fromCommandMenuItemExpressionsToConditionalRules } from 'src/engine/metadata-modules/flat-command-menu-item/utils/from-command-menu-item-expressions-to-conditional-rules.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { CommandMenuItemAvailabilityType } from 'twenty-shared/types';
import { EngineComponentKey } from 'src/engine/metadata-modules/command-menu-item/enums/engine-component-key.enum';
import { isObjectMetadataCommandMenuItemPayload } from 'src/engine/metadata-modules/command-menu-item/utils/is-object-metadata-command-menu-item-payload.util';
import { type FlatCommandMenuItem } from 'src/engine/metadata-modules/flat-command-menu-item/types/flat-command-menu-item.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { resolveEntityRelationUniversalIdentifiers } from 'src/engine/metadata-modules/flat-entity/utils/resolve-entity-relation-universal-identifiers.util';
import { type CreateCommandMenuItemInput } from 'src/engine/metadata-modules/command-menu-item/dtos/create-command-menu-item.input';

export const fromCreateCommandMenuItemInputToFlatCommandMenuItemToCreate = ({
  createCommandMenuItemInput,
  workspaceId,
  flatApplication,
  flatObjectMetadataMaps,
  flatFrontComponentMaps,
  flatPageLayoutMaps,
}: {
  createCommandMenuItemInput: CreateCommandMenuItemInput;
  workspaceId: string;
  flatApplication: FlatApplication;
} & Pick<
  AllFlatEntityMaps,
  'flatObjectMetadataMaps' | 'flatFrontComponentMaps' | 'flatPageLayoutMaps'
>): FlatCommandMenuItem => {
  const id = v7();
  const now = new Date().toISOString();

  const isNavigation =
    createCommandMenuItemInput.engineComponentKey ===
    EngineComponentKey.NAVIGATION;

  const navigationTargetObjectMetadataId = isNavigation
    ? (createCommandMenuItemInput.navigationTargetObjectMetadataId ??
      (isObjectMetadataCommandMenuItemPayload(
        createCommandMenuItemInput.payload,
      )
        ? createCommandMenuItemInput.payload.objectMetadataItemId
        : null))
    : null;

  const payload =
    !isNavigation || isDefined(navigationTargetObjectMetadataId)
      ? null
      : (createCommandMenuItemInput.payload ?? null);

  const {
    availabilityObjectMetadataUniversalIdentifier,
    frontComponentUniversalIdentifier,
    pageLayoutUniversalIdentifier,
    navigationTargetObjectMetadataUniversalIdentifier,
  } = resolveEntityRelationUniversalIdentifiers({
    metadataName: 'commandMenuItem',
    foreignKeyValues: {
      availabilityObjectMetadataId:
        createCommandMenuItemInput.availabilityObjectMetadataId,
      frontComponentId: createCommandMenuItemInput.frontComponentId,
      pageLayoutId: createCommandMenuItemInput.pageLayoutId,
      navigationTargetObjectMetadataId,
    },
    flatEntityMaps: {
      flatObjectMetadataMaps,
      flatFrontComponentMaps,
      flatPageLayoutMaps,
    },
  });

  const conditionalRulesFromExpressions =
    fromCommandMenuItemExpressionsToConditionalRules({
      conditionalAvailabilityExpression:
        createCommandMenuItemInput.conditionalAvailabilityExpression,
      conditionalPinnedExpression:
        createCommandMenuItemInput.conditionalPinnedExpression,
    });

  return {
    id,
    universalIdentifier: id,
    workflowVersionId: createCommandMenuItemInput.workflowVersionId ?? null,
    coreWorkflowVersionId:
      createCommandMenuItemInput.coreWorkflowVersionId ?? null,
    frontComponentId: createCommandMenuItemInput.frontComponentId ?? null,
    frontComponentUniversalIdentifier,
    engineComponentKey: createCommandMenuItemInput.engineComponentKey,
    label: createCommandMenuItemInput.label,
    icon: createCommandMenuItemInput.icon ?? null,
    shortLabel: createCommandMenuItemInput.shortLabel ?? null,
    position: createCommandMenuItemInput.position ?? 0,
    isPinned: createCommandMenuItemInput.isPinned ?? false,
    payload,
    hotKeys: createCommandMenuItemInput.hotKeys ?? null,
    availabilityType:
      createCommandMenuItemInput.availabilityType ??
      CommandMenuItemAvailabilityType.GLOBAL,
    availabilityObjectMetadataId:
      createCommandMenuItemInput.availabilityObjectMetadataId ?? null,
    availabilityNativePageKey:
      createCommandMenuItemInput.availabilityNativePageKey ?? null,
    conditionalAvailabilityExpression: isDefined(
      createCommandMenuItemInput.conditionalAvailability,
    )
      ? null
      : (createCommandMenuItemInput.conditionalAvailabilityExpression ?? null),
    conditionalPinnedExpression:
      createCommandMenuItemInput.conditionalPinnedExpression ?? null,
    conditionalAvailability:
      createCommandMenuItemInput.conditionalAvailability ??
      conditionalRulesFromExpressions.conditionalAvailability,
    conditionalPinned: conditionalRulesFromExpressions.conditionalPinned,
    availabilityObjectMetadataUniversalIdentifier,
    navigationTargetObjectMetadataId,
    navigationTargetObjectMetadataUniversalIdentifier,
    pageLayoutId: createCommandMenuItemInput.pageLayoutId ?? null,
    pageLayoutUniversalIdentifier,
    workspaceId,
    applicationId: flatApplication.id,
    applicationUniversalIdentifier: flatApplication.universalIdentifier,
    isActive: true,
    isSystemSideEffect: false,
    overrides: null,
    universalOverrides: null,
    createdAt: now,
    updatedAt: now,
  };
};
