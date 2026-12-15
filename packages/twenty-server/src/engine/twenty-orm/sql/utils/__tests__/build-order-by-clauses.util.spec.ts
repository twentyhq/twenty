import { buildOrderByClauses } from 'src/engine/twenty-orm/sql/utils/build-order-by-clauses.util';

describe('buildOrderByClauses', () => {
  it('should keep the collation of an order by condition', () => {
    expect(
      buildOrderByClauses({
        orderByOrExpression: {
          'company.name': {
            order: 'DESC',
            nulls: 'NULLS LAST',
            collation: 'en-x-icu',
          },
          'company.employees': 'ASC',
        },
        direction: 'ASC',
        normaliseColumnExpression: (expression) =>
          expression
            .split('.')
            .map((part) => `"${part}"`)
            .join('.'),
      }),
    ).toEqual([
      {
        expression: '"company"."name"',
        direction: 'DESC',
        nulls: 'NULLS LAST',
        collation: 'en-x-icu',
      },
      { expression: '"company"."employees"', direction: 'ASC' },
    ]);
  });
});
