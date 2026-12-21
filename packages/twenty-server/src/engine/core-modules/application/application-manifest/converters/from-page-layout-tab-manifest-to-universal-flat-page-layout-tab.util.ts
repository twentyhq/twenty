import { type NormalizedPageLayoutTabManifest } from 'twenty-shared/application';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

import { fromConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-conditional-availability-expression-to-node-or-throw.util';
import { type ExistingApplicationState } from 'src/engine/core-modules/application/application-manifest/types/existing-application-state.type';
import { type UniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-tab.type';

export const fromPageLayoutTabManifestToUniversalFlatPageLayoutTab = ({
  pageLayoutTabManifest,
  pageLayoutUniversalIdentifier,
  conditionalAvailabilityFields,
  existingApplicationState,
  applicationUniversalIdentifier,
  now,
}: {
  pageLayoutTabManifest: NormalizedPageLayoutTabManifest;
  pageLayoutUniversalIdentifier: string;
  conditionalAvailabilityFields: ExpressionFieldDescriptor[] | undefined;
  existingApplicationState: ExistingApplicationState | undefined;
  applicationUniversalIdentifier: string;
  now: string;
}): UniversalFlatPageLayoutTab => {
  return {
    universalIdentifier: pageLayoutTabManifest.universalIdentifier,
    applicationUniversalIdentifier,
    title: pageLayoutTabManifest.title,
    position: pageLayoutTabManifest.position,
    pageLayoutUniversalIdentifier,
    icon: pageLayoutTabManifest.icon ?? null,
    layoutMode: pageLayoutTabManifest.layoutMode,
    conditionalAvailability: fromConditionalAvailabilityExpressionToNodeOrThrow(
      {
        expression: pageLayoutTabManifest.conditionalAvailability,
        metadataName: 'pageLayoutTab',
        fields: conditionalAvailabilityFields,
        entityLabel: pageLayoutTabManifest.title,
        savedConditionalAvailability:
          existingApplicationState?.existingAllFlatEntityMaps
            .flatPageLayoutTabMaps.byUniversalIdentifier[
            pageLayoutTabManifest.universalIdentifier
          ]?.conditionalAvailability,
        existingApplicationState,
      },
    ),
    isActive: true,
    isSystemSideEffect: false,
    widgetUniversalIdentifiers: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    overrides: null,
  };
};
