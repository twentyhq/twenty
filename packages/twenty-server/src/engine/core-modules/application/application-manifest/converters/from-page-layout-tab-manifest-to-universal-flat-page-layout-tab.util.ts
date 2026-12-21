import { type NormalizedPageLayoutTabManifest } from 'twenty-shared/application';
import { type ExpressionFieldDescriptor } from 'twenty-shared/types';

import { fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow } from 'src/engine/core-modules/application/application-manifest/converters/from-page-layout-conditional-availability-expression-to-node-or-throw.util';
import { type FlatApplication } from 'src/engine/core-modules/application/types/flat-application.type';
import { type AllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/all-flat-entity-maps.type';
import { type UniversalFlatPageLayoutTab } from 'src/engine/workspace-manager/workspace-migration/universal-flat-entity/types/universal-flat-page-layout-tab.type';

export const fromPageLayoutTabManifestToUniversalFlatPageLayoutTab = ({
  pageLayoutTabManifest,
  pageLayoutUniversalIdentifier,
  conditionalAvailabilityFields,
  ownerFlatApplication,
  existingAllFlatEntityMaps,
  applicationUniversalIdentifier,
  now,
}: {
  pageLayoutTabManifest: NormalizedPageLayoutTabManifest;
  pageLayoutUniversalIdentifier: string;
  conditionalAvailabilityFields: ExpressionFieldDescriptor[] | undefined;
  ownerFlatApplication: Pick<FlatApplication, 'id'>;
  existingAllFlatEntityMaps: Pick<
    AllFlatEntityMaps,
    'flatFieldMetadataMaps' | 'flatPageLayoutTabMaps'
  >;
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
    conditionalAvailability:
      fromPageLayoutConditionalAvailabilityExpressionToNodeOrThrow({
        expression: pageLayoutTabManifest.conditionalAvailability,
        metadataName: 'pageLayoutTab',
        fields: conditionalAvailabilityFields,
        entityLabel: pageLayoutTabManifest.title,
        savedConditionalAvailability:
          existingAllFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier[
            pageLayoutTabManifest.universalIdentifier
          ]?.conditionalAvailability,
        ownerFlatApplication,
        existingAllFlatEntityMaps,
      }),
    isActive: true,
    isSystemSideEffect: false,
    widgetUniversalIdentifiers: [],
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    overrides: null,
  };
};
