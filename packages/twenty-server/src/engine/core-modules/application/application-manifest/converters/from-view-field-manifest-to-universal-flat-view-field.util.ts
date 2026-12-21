import { type ViewFieldManifest } from 'twenty-shared/application';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { normalizeViewFieldLabel } from 'twenty-shared/utils';

import { fromConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-expression-to-node-or-throw.util';
import { type ExistingApplicationState } from 'src/engine/core-modules/application/application-manifest/types/existing-application-state.type';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';

export const fromViewFieldManifestToUniversalFlatViewField = ({
  viewFieldManifest,
  viewUniversalIdentifier,
  conditionalAvailabilityFields,
  existingApplicationState,
  applicationUniversalIdentifier,
  now,
}: {
  viewFieldManifest: ViewFieldManifest;
  viewUniversalIdentifier: string;
  conditionalAvailabilityFields: ExpressionFieldDescriptor[] | undefined;
  existingApplicationState: ExistingApplicationState | undefined;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatViewField => {
  return {
    universalIdentifier: viewFieldManifest.universalIdentifier,
    applicationUniversalIdentifier,
    fieldMetadataUniversalIdentifier:
      viewFieldManifest.fieldMetadataUniversalIdentifier,
    viewUniversalIdentifier,
    viewFieldGroupUniversalIdentifier:
      viewFieldManifest.viewFieldGroupUniversalIdentifier ?? null,
    isVisible: viewFieldManifest.isVisible ?? true,
    isActive: true,
    isSystemSideEffect: false,
    isCanonical: viewFieldManifest.isCanonical ?? true,
    size: viewFieldManifest.size ?? 0,
    position: viewFieldManifest.position,
    aggregateOperation: viewFieldManifest.aggregateOperation ?? null,
    relationTargetFieldMetadataUniversalIdentifier:
      viewFieldManifest.relationTargetFieldMetadataUniversalIdentifier ?? null,
    universalRelationScope: viewFieldManifest.relationScope ?? null,
    label: normalizeViewFieldLabel(viewFieldManifest.label ?? null),
    conditionalAvailability: fromConditionalAvailabilityExpressionToNodeOrThrow(
      {
        expression: viewFieldManifest.conditionalAvailability,
        metadataName: 'viewField',
        fields: conditionalAvailabilityFields,
        entityLabel:
          viewFieldManifest.label ?? viewFieldManifest.universalIdentifier,
        savedConditionalAvailability:
          existingApplicationState?.existingAllFlatEntityMaps.flatViewFieldMaps
            .byUniversalIdentifier[viewFieldManifest.universalIdentifier]
            ?.conditionalAvailability,
        existingApplicationState,
      },
    ),
    universalOverrides: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
};
