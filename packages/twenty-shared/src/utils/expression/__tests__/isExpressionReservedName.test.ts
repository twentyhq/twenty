import { isExpressionReservedName } from '@/utils/expression/isExpressionReservedName';

const isReservedRoot = (name: string) =>
  isExpressionReservedName({ name, isMember: false });

const isReservedMember = (name: string) =>
  isExpressionReservedName({ name, isMember: true });

describe('isExpressionReservedName', () => {
  it('should reserve now, previous, functions, operators and constants as a root name', () => {
    expect(
      [
        'now',
        'previous',
        'isDefined',
        'includes',
        'not',
        'and',
        'or',
        'in',
        'true',
      ].every(isReservedRoot),
    ).toBe(true);
  });

  it('should reserve only operators and constants after a dot', () => {
    expect(['and', 'abs', 'length', 'true'].every(isReservedMember)).toBe(true);
    expect(['now', 'previous', 'isDefined'].some(isReservedMember)).toBe(false);
  });

  it('should not reserve an ordinary field name', () => {
    expect(isReservedRoot('deadline')).toBe(false);
    expect(isReservedMember('deadline')).toBe(false);
  });
});
