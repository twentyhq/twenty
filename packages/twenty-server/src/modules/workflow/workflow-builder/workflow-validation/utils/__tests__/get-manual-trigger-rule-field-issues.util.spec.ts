import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getManualTriggerRuleFieldIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-manual-trigger-rule-field-issues.util';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const flatFieldMetadataMaps = {
  byUniversalIdentifier: {
    'company-name': { objectMetadataId: 'company-id' },
    'person-name': { objectMetadataId: 'person-id' },
  },
} as unknown as FlatEntityMaps<FlatFieldMetadata>;

const getIssues = (conditionalAvailability: ConditionalEvaluationNode) =>
  getManualTriggerRuleFieldIssues({
    trigger: {
      name: 'Launch manually',
      type: WorkflowTriggerType.MANUAL,
      settings: {
        outputSchema: {},
        availability: {
          type: 'SINGLE_RECORD',
          objectNameSingular: 'company',
        },
        conditionalAvailability,
      },
    },
    flatFieldMetadataMaps,
    objectIdByNameSingular: { company: 'company-id', person: 'person-id' },
  });

describe('getManualTriggerRuleFieldIssues', () => {
  it('accepts a field of the trigger object', () => {
    expect(
      getIssues({
        type: 'FIELD',
        record: 'currentRecord',
        fieldUniversalIdentifier: 'company-name',
      }),
    ).toEqual([]);
  });

  it.each([
    ['a field of another object', { fieldUniversalIdentifier: 'person-name' }],
    [
      'a related record field',
      {
        fieldUniversalIdentifier: 'person-name',
        relationFieldUniversalIdentifier: 'company-name',
      },
    ],
  ])('reports %s', (_, fieldNode) => {
    expect(
      getIssues({ type: 'FIELD', record: 'currentRecord', ...fieldNode }),
    ).toEqual([
      expect.objectContaining({
        code: 'FIELD_NOT_FOUND',
        path: 'settings.conditionalAvailability',
      }),
    ]);
  });
});
