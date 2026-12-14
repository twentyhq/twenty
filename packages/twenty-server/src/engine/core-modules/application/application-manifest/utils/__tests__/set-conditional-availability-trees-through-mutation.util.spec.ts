import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { FieldMetadataType } from 'twenty-shared/types';

import { setConditionalAvailabilityTreesThroughMutation } from 'src/engine/core-modules/application/application-manifest/utils/set-conditional-availability-trees-through-mutation.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';

const SAVED_TREE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: {
    type: 'FIELD',
    record: 'currentRecord',
    fieldUniversalIdentifier: 'stage-field',
  },
  right: { type: 'LITERAL', value: 'PROPOSAL' },
};

const buildProposalTabMaps = (
  conditionalAvailability: ConditionalEvaluationNode | null,
) => ({
  ...createEmptyAllFlatEntityMaps().flatPageLayoutTabMaps,
  byUniversalIdentifier: {
    'proposal-tab': {
      universalIdentifier: 'proposal-tab',
      pageLayoutUniversalIdentifier: 'opportunity-page',
      conditionalAvailability,
    } as FlatPageLayoutTab,
  },
});

const syncProposalTabWhileStageFieldIsDeactivated = (
  conditionalAvailability: string,
) => {
  const existingAllFlatEntityMaps = {
    ...createEmptyAllFlatEntityMaps(),
    flatPageLayoutTabMaps: buildProposalTabMaps(SAVED_TREE),
  };
  const allUniversalFlatEntityMapsToMutate = {
    ...createEmptyAllFlatEntityMaps(),
    flatPageLayoutTabMaps: buildProposalTabMaps(null),
  };

  existingAllFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier[
    'opportunity-page'
  ] = {
    universalIdentifier: 'opportunity-page',
    objectMetadataUniversalIdentifier: 'opportunity',
  } as FlatPageLayout;
  existingAllFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
    'stage-field'
  ] = getFlatFieldMetadataMock({
    universalIdentifier: 'stage-field',
    name: 'stage',
    type: FieldMetadataType.SELECT,
    isActive: false,
    objectMetadataId: 'opportunity-id',
    objectMetadataUniversalIdentifier: 'opportunity',
  });

  setConditionalAvailabilityTreesThroughMutation({
    manifest: {
      pageLayoutTabs: [
        {
          universalIdentifier: 'proposal-tab',
          pageLayoutUniversalIdentifier: 'opportunity-page',
          title: 'Proposal',
          position: 0,
          conditionalAvailability,
        },
      ],
    },
    databaseEventTriggerManifestLookup: {
      objectMaps: [existingAllFlatEntityMaps.flatObjectMetadataMaps],
      fieldMaps: [existingAllFlatEntityMaps.flatFieldMetadataMaps],
    },
    ownerFlatApplication: { id: 'owner-application-id' },
    existingAllFlatEntityMaps,
    allUniversalFlatEntityMapsToMutate,
  });

  return allUniversalFlatEntityMapsToMutate.flatPageLayoutTabMaps
    .byUniversalIdentifier['proposal-tab'].conditionalAvailability;
};

describe('setConditionalAvailabilityTreesThroughMutation', () => {
  it('should keep the saved rule when the workspace deactivated the field it reads', () => {
    expect(
      syncProposalTabWhileStageFieldIsDeactivated(
        'currentRecord.stage == "PROPOSAL"',
      ),
    ).toEqual(SAVED_TREE);
  });

  it('should refuse a changed rule that reads a deactivated field', () => {
    expect(() =>
      syncProposalTabWhileStageFieldIsDeactivated(
        'currentRecord.stage == "WON"',
      ),
    ).toThrow(
      'pageLayoutTab "Proposal" has an invalid visibility rule: Unknown field "stage"',
    );
  });
});
