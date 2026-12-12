import { printFormulaFieldText } from 'src/engine/metadata-modules/formula-field/utils/print-formula-field-text.util';

describe('printFormulaFieldText', () => {
  it('should keep a stored evaluation, so an exported formula stays stored', () => {
    expect(
      printFormulaFieldText({
        formula: { tree: { type: 'LITERAL', value: 5 }, evaluation: 'STORED' },
        fields: [],
      }),
    ).toEqual({ expression: '5', evaluation: 'STORED' });
  });

  it('should leave the evaluation out of a query-time formula', () => {
    expect(
      printFormulaFieldText({
        formula: { tree: { type: 'LITERAL', value: 5 } },
        fields: [],
      }),
    ).toEqual({ expression: '5' });
  });
});
