import { type NormalizedPageLayoutWidgetManifest } from 'twenty-shared/application';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

import { fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-conditional-availability-expression-to-node-or-throw.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { getLegacyWidgetConditionalAvailability } from 'src/engine/core-modules/application/application-manifest/utils/get-legacy-widget-conditional-availability.util';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';

export const fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget = ({
  pageLayoutWidgetManifest,
  pageLayoutTabUniversalIdentifier,
  conditionalAvailabilityFields,
  ownerFlatApplication,
  existingAllFlatEntityMaps,
  applicationUniversalIdentifier,
  now,
}: {
  pageLayoutWidgetManifest: NormalizedPageLayoutWidgetManifest;
  pageLayoutTabUniversalIdentifier: string;
  conditionalAvailabilityFields: ExpressionFieldDescriptor[] | undefined;
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  existingAllFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatFieldMetadataMaps' | 'flatPageLayoutWidgetMaps'
  >;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatPageLayoutWidget => {
  return {
    universalIdentifier: pageLayoutWidgetManifest.universalIdentifier,
    applicationUniversalIdentifier,
    pageLayoutTabUniversalIdentifier,
    title: pageLayoutWidgetManifest.title,
    isActive: true,
    isSystemSideEffect: false,
    type: pageLayoutWidgetManifest.type,
    objectMetadataUniversalIdentifier:
      pageLayoutWidgetManifest.objectUniversalIdentifier ?? null,
    conditionalDisplay: pageLayoutWidgetManifest.conditionalDisplay ?? null,
    position: pageLayoutWidgetManifest.position,
    universalConfiguration:
      pageLayoutWidgetManifest.configuration as UniversalFlatPageLayoutWidget['universalConfiguration'],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    conditionalAvailabilityExpression: null,
    conditionalAvailability:
      fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow({
        expression: pageLayoutWidgetManifest.conditionalAvailability,
        metadataName: 'pageLayoutWidget',
        fields: conditionalAvailabilityFields,
        entityLabel: pageLayoutWidgetManifest.title,
        savedConditionalAvailability:
          existingAllFlatEntityMaps.flatPageLayoutWidgetMaps
            .byUniversalIdentifier[pageLayoutWidgetManifest.universalIdentifier]
            ?.conditionalAvailability,
        ownerFlatApplication,
        existingAllFlatEntityMaps,
      }) ??
      getLegacyWidgetConditionalAvailability(
        pageLayoutWidgetManifest.conditionalDisplay,
      ),
    universalOverrides: null,
  };
};
