import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatFieldMetadata } from 'src/engine/metadata-modules/flat-field-metadata/types/flat-field-metadata.type';
import { getManualTriggerRuleFieldIssues } from 'src/modules/workflow/workflow-builder/workflow-validation/utils/get-manual-trigger-rule-field-issues.util';
import { WorkflowTriggerType } from 'src/modules/workflow/workflow-trigger/types/workflow-trigger.type';

const flatFieldMetadataMaps = {
  byUniversalIdentifier: {
    'company-name': {
      name: 'name',
      objectMetadataId: 'company-id',
      isActive: true,
    },
    'company-tagline': {
      name: 'tagline',
      objectMetadataId: 'company-id',
      isActive: false,
    },
    'person-name': {
      name: 'name',
      objectMetadataId: 'person-id',
      isActive: true,
    },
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
  it('accepts an active field of the trigger object', () => {
    expect(
      getIssues({
        type: 'FIELD',
        record: 'currentRecord',
        fieldUniversalIdentifier: 'company-name',
      }),
    ).toEqual([]);
  });

  it.each([
    [
      'a field of another object',
      { record: 'currentRecord', fieldUniversalIdentifier: 'person-name' },
      'FIELD_NOT_FOUND',
    ],
    [
      'a deactivated field',
      { record: 'currentRecord', fieldUniversalIdentifier: 'company-tagline' },
      'FIELD_REFERENCE_NOT_SUPPORTED',
    ],
    [
      'a related record field',
      {
        record: 'currentRecord',
        fieldUniversalIdentifier: 'person-name',
        relationFieldUniversalIdentifier: 'company-name',
      },
      'FIELD_REFERENCE_NOT_SUPPORTED',
    ],
    [
      'a field read from another variable',
      { record: 'selectedRecords', fieldUniversalIdentifier: 'company-name' },
      'FIELD_REFERENCE_NOT_SUPPORTED',
    ],
  ])('reports %s', (_, fieldNode, code) => {
    expect(getIssues({ type: 'FIELD', ...fieldNode })).toEqual([
      expect.objectContaining({
        code,
        path: 'settings.conditionalAvailability',
      }),
    ]);
  });
});
