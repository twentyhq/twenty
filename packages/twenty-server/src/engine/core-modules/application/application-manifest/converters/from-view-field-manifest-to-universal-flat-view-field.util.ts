import { type ViewFieldManifest } from 'twenty-shared/application';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';
import { normalizeViewFieldLabel } from 'twenty-shared/utils';

import { fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-conditional-availability-expression-to-node-or-throw.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type UniversalFlatViewField } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-view-field.type';

export const fromViewFieldManifestToUniversalFlatViewField = ({
  viewFieldManifest,
  viewUniversalIdentifier,
  conditionalAvailabilityFields,
  ownerFlatApplication,
  existingAllFlatEntityMaps,
  applicationUniversalIdentifier,
  now,
}: {
  viewFieldManifest: ViewFieldManifest;
  viewUniversalIdentifier: string;
  conditionalAvailabilityFields: ExpressionFieldDescriptor[] | undefined;
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  existingAllFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatFieldMetadataMaps' | 'flatViewFieldMaps'
  >;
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
    conditionalAvailability:
      fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow({
        expression: viewFieldManifest.conditionalAvailability,
        metadataName: 'viewField',
        fields: conditionalAvailabilityFields,
        entityLabel:
          viewFieldManifest.label ?? viewFieldManifest.universalIdentifier,
        savedConditionalAvailability:
          existingAllFlatEntityMaps.flatViewFieldMaps.byUniversalIdentifier[
            viewFieldManifest.universalIdentifier
          ]?.conditionalAvailability,
        ownerFlatApplication,
        existingAllFlatEntityMaps,
      }),
    universalOverrides: null,
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
  };
};
