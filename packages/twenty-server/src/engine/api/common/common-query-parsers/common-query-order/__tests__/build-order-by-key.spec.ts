import { FieldMetadataType } from 'twenty-shared/types';

import {
  buildOrderByColumnExpression,
  shouldUseCaseInsensitiveOrder,
} from 'src/engine/api/common/common-query-parsers/common-query-order/utils/build-order-by-column-expression.util';

describe('buildOrderByColumnExpression', () => {
  describe('returns unquoted column expressions for TypeORM', () => {
    it('should return unquoted alias.column format', () => {
      const result = buildOrderByColumnExpression('company', 'name');

      expect(result).toBe('company.name');
    });

    it('should work with different prefixes', () => {
      const result = buildOrderByColumnExpression('assignee', 'email');

      expect(result).toBe('assignee.email');
    });

    it('should handle composite column names (e.g., nameFirstName)', () => {
      const result = buildOrderByColumnExpression('person', 'nameFirstName');

      expect(result).toBe('person.nameFirstName');
    });
  });
});

describe('shouldUseCaseInsensitiveOrder', () => {
  it('should return true for TEXT fields', () => {
    expect(shouldUseCaseInsensitiveOrder(FieldMetadataType.TEXT)).toBe(true);
  });

  it('should return false for SELECT fields', () => {
    expect(shouldUseCaseInsensitiveOrder(FieldMetadataType.SELECT)).toBe(false);
  });

  it('should return false for MULTI_SELECT fields', () => {
    expect(shouldUseCaseInsensitiveOrder(FieldMetadataType.MULTI_SELECT)).toBe(
      false,
    );
  });

  it('should return false for NUMBER fields', () => {
    expect(shouldUseCaseInsensitiveOrder(FieldMetadataType.NUMBER)).toBe(false);
  });

  it('should return false for DATE_TIME fields', () => {
    expect(shouldUseCaseInsensitiveOrder(FieldMetadataType.DATE_TIME)).toBe(
      false,
    );
  });

  it('should return false for UUID fields', () => {
    expect(shouldUseCaseInsensitiveOrder(FieldMetadataType.UUID)).toBe(false);
  });

  it('should return false for BOOLEAN fields', () => {
    expect(shouldUseCaseInsensitiveOrder(FieldMetadataType.BOOLEAN)).toBe(
      false,
    );
  });
});
