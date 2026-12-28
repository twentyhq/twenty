import { parse } from 'graphql';
import { isDefined } from 'twenty-shared/utils';

import { findOperationDefinition } from 'src/engine/api/graphql/direct-execution/utils/find-operation-definition.util';
import { countWrittenGraphqlFields } from 'src/engine/core-modules/graphql/utils/count-written-graphql-fields.util';

const countWrittenFields = (query: string) => {
  const document = parse(query);
  const operation = findOperationDefinition(document, 'Executed');

  if (!isDefined(operation)) {
    throw new Error('Missing operation');
  }

  return countWrittenGraphqlFields({ document, operation });
};

describe('countWrittenGraphqlFields', () => {
  it('counts each reached fragment once', () => {
    expect(
      countWrittenFields(`
        query Executed { companies { ...Outer ...Outer } }
        fragment Outer on Company { name ...Inner ...Inner }
        fragment Inner on Company { id }
      `),
    ).toBe(3);
  });

  it.each([
    ['an unused fragment', 'fragment Unused on Company { a b c }'],
    ['another operation', 'query Other { a b c }'],
  ])('ignores the fields of %s', (_, unreachedDefinition) => {
    expect(
      countWrittenFields(
        `query Executed { companies { id } } ${unreachedDefinition}`,
      ),
    ).toBe(2);
  });

  it('ignores introspection fields and everything under them', () => {
    expect(
      countWrittenFields(`
        query Executed { companies { id __typename { a ...Hidden } } }
        fragment Hidden on Company { b c }
      `),
    ).toBe(2);
  });
});
