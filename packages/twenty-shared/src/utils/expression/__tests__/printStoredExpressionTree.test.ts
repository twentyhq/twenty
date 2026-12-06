import { FieldMetadataType } from '@/types/FieldMetadataType';
import { printStoredExpressionTree } from '@/utils/expression/printStoredExpressionTree';

const FIELDS = [
  {
    name: 'dealStage',
    type: FieldMetadataType.SELECT,
    universalIdentifier: 'stage-universal-identifier',
  },
];

describe('printStoredExpressionTree', () => {
  it('should print the fields a tree reads with their current names', () => {
    expect(
      printStoredExpressionTree({
        tree: {
          type: 'COMPARISON',
          operator: 'NOT_EQUAL',
          left: {
            type: 'FIELD',
            fieldUniversalIdentifier: 'stage-universal-identifier',
            isPreviousValue: true,
          },
          right: { type: 'LITERAL', value: 'WON' },
        },
        fields: FIELDS,
      }),
    ).toBe('previous.dealStage != "WON"');
  });

  it.each([null, undefined, { type: 'UNKNOWN' }])(
    'should print nothing for a tree it cannot read: %p',
    (tree) => {
      expect(printStoredExpressionTree({ tree, fields: FIELDS })).toBe(
        undefined,
      );
    },
  );
});
