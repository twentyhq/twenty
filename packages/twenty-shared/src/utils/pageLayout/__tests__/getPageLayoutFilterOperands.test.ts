import { ViewFilterOperand } from '@/types/ViewFilterOperand';
import { getPageLayoutFilterOperands } from '@/utils/pageLayout/getPageLayoutFilterOperands';

describe('getPageLayoutFilterOperands', () => {
  it('should offer every date view filter operand except relative dates', () => {
    const operands = getPageLayoutFilterOperands('DATE');

    expect(operands).not.toContain(ViewFilterOperand.IS_RELATIVE);
    expect(operands).toContain(ViewFilterOperand.IS_BETWEEN);
    expect(operands).toContain(ViewFilterOperand.IS_EMPTY);
  });

  it('should offer only is and is not on select filters', () => {
    expect(getPageLayoutFilterOperands('SELECT')).toEqual([
      ViewFilterOperand.IS,
      ViewFilterOperand.IS_NOT,
    ]);
  });

  it('should offer only is and is not on relation filters', () => {
    expect(getPageLayoutFilterOperands('RELATION')).toEqual([
      ViewFilterOperand.IS,
      ViewFilterOperand.IS_NOT,
    ]);
  });
});
