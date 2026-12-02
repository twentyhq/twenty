import { FieldMetadataType } from '@/types/FieldMetadataType';
import { RelationType } from '@/types/RelationType';
import { type ValidationRuleFieldDescriptor } from '@/types/ValidationRuleFieldDescriptor';
import { isFormulaExpressionComputableOnWrite } from '@/utils/formula/isFormulaExpressionComputableOnWrite';

const FIELDS: ValidationRuleFieldDescriptor[] = [
  {
    name: 'employees',
    type: FieldMetadataType.NUMBER,
    universalIdentifier: 'company-employees',
  },
  {
    name: 'foundedAt',
    type: FieldMetadataType.DATE_TIME,
    universalIdentifier: 'company-founded-at',
  },
  {
    name: 'updatedAt',
    type: FieldMetadataType.DATE_TIME,
    universalIdentifier: 'company-updated-at',
  },
  {
    name: 'opportunityCount',
    type: FieldMetadataType.NUMBER,
    universalIdentifier: 'company-opportunity-count',
    formulaEvaluation: 'STORED',
  },
  {
    name: 'doubledEmployees',
    type: FieldMetadataType.NUMBER,
    universalIdentifier: 'company-doubled-employees',
    formulaEvaluation: 'WRITE_TIME',
  },
  {
    name: 'accountOwner',
    type: FieldMetadataType.RELATION,
    universalIdentifier: 'company-account-owner',
    relationType: RelationType.MANY_TO_ONE,
    relationTargetFields: [
      {
        name: 'seniority',
        type: FieldMetadataType.NUMBER,
        universalIdentifier: 'member-seniority',
      },
    ],
  },
  {
    name: 'opportunities',
    type: FieldMetadataType.RELATION,
    universalIdentifier: 'company-opportunities',
    relationType: RelationType.ONE_TO_MANY,
    relationTargetFields: [],
  },
];

const isComputableOnWrite = (expression: string) =>
  isFormulaExpressionComputableOnWrite({ expression, fields: FIELDS });

describe('isFormulaExpressionComputableOnWrite', () => {
  it('should accept a formula reading its own record, or a formula computed on write', () => {
    expect(isComputableOnWrite('employees * 2')).toBe(true);
    expect(isComputableOnWrite('doubledEmployees + 1')).toBe(true);
  });

  it.each([
    'accountOwner.seniority + 1',
    'count(opportunities)',
    'opportunityCount + 1',
    'dateDiff(foundedAt, now, "DAY")',
    'dateDiff(foundedAt, updatedAt, "DAY")',
    'unknownField + 1',
  ])('should refuse %s', (expression) => {
    expect(isComputableOnWrite(expression)).toBe(false);
  });
});
