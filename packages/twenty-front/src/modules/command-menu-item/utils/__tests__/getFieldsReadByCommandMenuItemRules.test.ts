import { getFieldsReadByCommandMenuItemRules } from '@/command-menu-item/utils/getFieldsReadByCommandMenuItemRules';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';
import { getMockFieldMetadataItemOrThrow } from '~/testing/utils/getMockFieldMetadataItemOrThrow';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const opportunity = getMockObjectMetadataItemOrThrow('opportunity');

const stageField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunity,
  fieldName: 'stage',
});

const ownerField = getMockFieldMetadataItemOrThrow({
  objectMetadataItem: opportunity,
  fieldName: 'owner',
});

const STAGE_IS_PROPOSAL_AND_OWNER_IS_ME_RULE: ConditionalEvaluationNode = {
  type: 'GROUP',
  logicalOperator: 'AND',
  children: [
    {
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: {
        type: 'FIELD',
        record: 'currentRecord',
        fieldUniversalIdentifier:
          stageField.universalIdentifier ?? stageField.id,
      },
      right: { type: 'LITERAL', value: 'PROPOSAL' },
    },
    {
      type: 'COMPARISON',
      operator: 'EQUAL',
      left: {
        type: 'FIELD',
        record: 'currentRecord',
        relationFieldUniversalIdentifier:
          ownerField.universalIdentifier ?? ownerField.id,
        fieldUniversalIdentifier: 'workspace-member-id-universal-identifier',
      },
      right: { type: 'VARIABLE', path: 'currentWorkspaceMember.id' },
    },
  ],
};

describe('getFieldsReadByCommandMenuItemRules', () => {
  it('should return the fields and relation fields read by the rules of the object', () => {
    expect(
      getFieldsReadByCommandMenuItemRules({
        commandMenuItems: [
          {
            availabilityObjectMetadataId: opportunity.id,
            conditionalAvailability: STAGE_IS_PROPOSAL_AND_OWNER_IS_ME_RULE,
          },
          {
            availabilityObjectMetadataId: opportunity.id,
            conditionalAvailability: null,
          },
        ],
        objectMetadataItem: opportunity,
      })
        .map(({ name }) => name)
        .sort(),
    ).toEqual(['owner', 'stage']);
  });

  it('should ignore the rules of other objects', () => {
    expect(
      getFieldsReadByCommandMenuItemRules({
        commandMenuItems: [
          {
            availabilityObjectMetadataId: 'company-object-metadata-id',
            conditionalAvailability: STAGE_IS_PROPOSAL_AND_OWNER_IS_ME_RULE,
          },
        ],
        objectMetadataItem: opportunity,
      }),
    ).toEqual([]);
  });
});
