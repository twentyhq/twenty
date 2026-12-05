import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { FieldMetadataType } from 'twenty-shared/types';

import { resolveManifestConditionalAvailabilityOrThrow } from 'src/engine/core-modules/application/application-manifest/utils/resolve-manifest-conditional-availability-or-throw.util';
import { createEmptyAllFlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/constant/create-empty-all-flat-entity-maps.constant';
import { getFlatFieldMetadataMock } from 'src/engine/metadata-modules/flat-field-metadata/__mocks__/get-flat-field-metadata.mock';
import { type FlatPageLayoutTab } from 'src/engine/metadata-modules/flat-page-layout-tab/types/flat-page-layout-tab.type';
import { type FlatPageLayout } from 'src/engine/metadata-modules/flat-page-layout/types/flat-page-layout.type';

const PROPOSAL_RULE: ConditionalEvaluationNode = {
  type: 'COMPARISON',
  operator: 'EQUAL',
  left: {
    type: 'FIELD',
    record: 'currentRecord',
    fieldUniversalIdentifier: 'stage-field',
  },
  right: { type: 'LITERAL', value: 'PROPOSAL' },
};

const resolve = ({
  conditionalAvailability,
  fieldName = 'stage',
  savedRule = null,
}: {
  conditionalAvailability: ConditionalEvaluationNode | string;
  fieldName?: string;
  savedRule?: ConditionalEvaluationNode | null;
}) => {
  const existingFlatEntityMaps = createEmptyAllFlatEntityMaps();

  existingFlatEntityMaps.flatPageLayoutMaps.byUniversalIdentifier.layout = {
    objectMetadataUniversalIdentifier: 'opportunity',
  } as FlatPageLayout;
  existingFlatEntityMaps.flatPageLayoutTabMaps.byUniversalIdentifier.tab = {
    conditionalAvailability: savedRule,
  } as FlatPageLayoutTab;
  existingFlatEntityMaps.flatFieldMetadataMaps.byUniversalIdentifier[
    'stage-field'
  ] = getFlatFieldMetadataMock({
    universalIdentifier: 'stage-field',
    name: fieldName,
    type: FieldMetadataType.SELECT,
    objectMetadataId: 'opportunity-id',
    objectMetadataUniversalIdentifier: 'opportunity',
    applicationId: 'other-application-id',
  });

  return resolveManifestConditionalAvailabilityOrThrow({
    manifest: {
      universalIdentifier: 'tab',
      title: 'Proposal',
      conditionalAvailability,
    },
    metadataName: 'pageLayoutTab',
    pageLayoutUniversalIdentifier: 'layout',
    ownerFlatApplication: { id: 'owner-application-id' },
    manifestFlatEntityMaps: createEmptyAllFlatEntityMaps(),
    existingFlatEntityMaps,
  });
};

describe('resolveManifestConditionalAvailabilityOrThrow', () => {
  it('should turn text into a tree that reads fields by identifier', () => {
    expect(
      resolve({ conditionalAvailability: 'currentRecord.stage == "PROPOSAL"' }),
    ).toEqual(PROPOSAL_RULE);
  });

  it('should leave a tree as written', () => {
    expect(resolve({ conditionalAvailability: PROPOSAL_RULE })).toBe(
      PROPOSAL_RULE,
    );
  });

  it('should keep the saved rule when the workspace renamed its field', () => {
    expect(
      resolve({
        conditionalAvailability: 'currentRecord.stage == "PROPOSAL"',
        fieldName: 'phase',
        savedRule: PROPOSAL_RULE,
      }),
    ).toEqual(PROPOSAL_RULE);
  });

  it('should refuse the old field name in a rule that changed', () => {
    expect(() =>
      resolve({
        conditionalAvailability: 'currentRecord.stage == "WON"',
        fieldName: 'phase',
        savedRule: PROPOSAL_RULE,
      }),
    ).toThrow(
      'pageLayoutTab "Proposal" has an invalid visibility rule: Unknown field "stage"',
    );
  });
});
