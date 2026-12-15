import { getFieldsReadByCommandMenuItemRules } from '@/command-menu-item/utils/getFieldsReadByCommandMenuItemRules';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type ConditionalEvaluationNode } from 'twenty-shared/conditional-evaluation';

const OPPORTUNITY_OBJECT_METADATA_ID = 'opportunity-object-metadata-id';

const STAGE_FIELD = {
  id: 'stage-field-id',
  name: 'stage',
  universalIdentifier: 'stage-universal-identifier',
} as FieldMetadataItem;

const OWNER_FIELD = {
  id: 'owner-field-id',
  name: 'owner',
  universalIdentifier: 'owner-universal-identifier',
} as FieldMetadataItem;

const AMOUNT_FIELD = {
  id: 'amount-field-id',
  name: 'amount',
  universalIdentifier: 'amount-universal-identifier',
} as FieldMetadataItem;

const OPPORTUNITY_OBJECT_METADATA_ITEM = {
  id: OPPORTUNITY_OBJECT_METADATA_ID,
  fields: [STAGE_FIELD, OWNER_FIELD, AMOUNT_FIELD],
};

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
        fieldUniversalIdentifier: STAGE_FIELD.universalIdentifier as string,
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
          OWNER_FIELD.universalIdentifier as string,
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
            availabilityObjectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
            conditionalAvailability: STAGE_IS_PROPOSAL_AND_OWNER_IS_ME_RULE,
          },
          {
            availabilityObjectMetadataId: OPPORTUNITY_OBJECT_METADATA_ID,
            conditionalAvailability: null,
          },
        ],
        objectMetadataItem: OPPORTUNITY_OBJECT_METADATA_ITEM,
      }).map(({ name }) => name),
    ).toEqual(['stage', 'owner']);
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
        objectMetadataItem: OPPORTUNITY_OBJECT_METADATA_ITEM,
      }),
    ).toEqual([]);
  });
});
