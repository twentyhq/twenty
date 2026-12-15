import { FieldMetadataType } from 'twenty-shared/types';

import {
  buildOrderByColumnExpression,
  getOrderByCollation,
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

describe('getOrderByCollation', () => {
  it('should order TEXT with the explicit ICU collation the frontend cache mirrors', () => {
    expect(getOrderByCollation(FieldMetadataType.TEXT)).toBe('en-x-icu');
  });

  it.each([
    FieldMetadataType.SELECT,
    FieldMetadataType.MULTI_SELECT,
    FieldMetadataType.NUMBER,
    FieldMetadataType.DATE_TIME,
    FieldMetadataType.UUID,
    FieldMetadataType.BOOLEAN,
  ])('should keep the native order for %s', (fieldType) => {
    expect(getOrderByCollation(fieldType)).toBeUndefined();
  });
});
