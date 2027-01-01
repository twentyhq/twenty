import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { getPageLayoutFilterOperands } from '@/utils/pageLayout/getPageLayoutFilterOperands';

describe('getPageLayoutFilterOperands', () => {
  it('should offer every date view filter operand', () => {
    const operands = getPageLayoutFilterOperands('DATE');

    expect(operands).toContain(ViewFilterOperand.IS_RELATIVE);
    expect(operands).toContain(ViewFilterOperand.IS_BETWEEN);
    expect(operands).toContain(ViewFilterOperand.IS_EMPTY);
  });

  it('should offer contains, does not contain and the empty checks on text filters', () => {
    expect(getPageLayoutFilterOperands('TEXT')).toEqual([
      ViewFilterOperand.CONTAINS,
      ViewFilterOperand.DOES_NOT_CONTAIN,
      ViewFilterOperand.IS_EMPTY,
      ViewFilterOperand.IS_NOT_EMPTY,
    ]);
  });

  it('should offer only is and is not on select filters', () => {
    expect(getPageLayoutFilterOperands('SELECT')).toEqual([
      ViewFilterOperand.IS,
      ViewFilterOperand.IS_NOT,
    ]);
  });

  it('should offer is, is not and the empty checks on relation filters', () => {
    expect(getPageLayoutFilterOperands('RELATION')).toEqual([
      ViewFilterOperand.IS,
      ViewFilterOperand.IS_NOT,
      ViewFilterOperand.IS_EMPTY,
      ViewFilterOperand.IS_NOT_EMPTY,
    ]);
  });

  it('should offer is, at least and at most on number filters', () => {
    expect(getPageLayoutFilterOperands('NUMBER')).toEqual([
      ViewFilterOperand.IS,
      ViewFilterOperand.GREATER_THAN_OR_EQUAL,
      ViewFilterOperand.LESS_THAN_OR_EQUAL,
    ]);
  });

  it('should offer only is on boolean filters', () => {
    expect(getPageLayoutFilterOperands('BOOLEAN')).toEqual([
      ViewFilterOperand.IS,
    ]);
  });
});
