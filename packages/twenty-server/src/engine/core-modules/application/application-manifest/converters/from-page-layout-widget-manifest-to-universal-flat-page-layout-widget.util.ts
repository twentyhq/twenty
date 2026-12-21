import { type NormalizedPageLayoutWidgetManifest } from 'twenty-shared/application';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

import { fromConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-expression-to-node-or-throw.util';
import { type ExistingApplicationState } from 'src/engine/core-modules/application/application-manifest/types/existing-application-state.type';
import { getLegacyWidgetConditionalAvailability } from 'src/engine/core-modules/application/application-manifest/utils/get-legacy-widget-conditional-availability.util';
import { type UniversalFlatPageLayoutWidget } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-widget.type';

export const fromPageLayoutWidgetManifestToUniversalFlatPageLayoutWidget = ({
  pageLayoutWidgetManifest,
  pageLayoutTabUniversalIdentifier,
  conditionalAvailabilityFields,
  existingApplicationState,
  applicationUniversalIdentifier,
  now,
}: {
  pageLayoutWidgetManifest: NormalizedPageLayoutWidgetManifest;
  pageLayoutTabUniversalIdentifier: string;
  conditionalAvailabilityFields: ExpressionFieldDescriptor[] | undefined;
  existingApplicationState: ExistingApplicationState | undefined;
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
      fromConditionalAvailabilityExpressionToNodeOrThrow({
        expression: pageLayoutWidgetManifest.conditionalAvailability,
        metadataName: 'pageLayoutWidget',
        fields: conditionalAvailabilityFields,
        entityLabel: pageLayoutWidgetManifest.title,
        savedConditionalAvailability:
          existingApplicationState?.existingAllFlatEntityMaps
            .flatPageLayoutWidgetMaps.byUniversalIdentifier[
            pageLayoutWidgetManifest.universalIdentifier
          ]?.conditionalAvailability,
        existingApplicationState,
      }) ??
      getLegacyWidgetConditionalAvailability(
        pageLayoutWidgetManifest.conditionalDisplay,
      ),
    universalOverrides: null,
  };
};
