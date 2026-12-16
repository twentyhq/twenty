import { parse } from 'graphql';

import { graphQLExtractTopLevelFields } from 'src/engine/api/graphql/direct-execution/utils/graphql-extract-top-level-fields.util';
import { isConnectionPageSelected } from 'src/engine/api/graphql/direct-execution/utils/is-connection-page-selected.util';
import { getGraphqlFieldSelections } from 'src/engine/api/graphql/workspace-resolver-builder/utils/get-graphql-field-selections.util';

describe('isConnectionPageSelected', () => {
  it.each([
    ['__typename count: totalCount', false],
    ['edges: totalCount pageInfo @include(if: false) { endCursor }', false],
    ['totalCount edges @skip(if: true) { cursor }', false],
    ['items: edges { cursor } totalCount', true],
    [
      'totalCount ... on CompanyConnection { paging: pageInfo { endCursor } }',
      true,
    ],
    ['pageInfo { hasNextPage }', true],
  ])('checks the included fields in %s', (selection, expected) => {
    const document = parse(`{ companies { ${selection} } }`);
    const fields = getGraphqlFieldSelections({
      fieldNodes: graphQLExtractTopLevelFields(document, undefined),
      fragments: {},
      variableValues: {},
    });

    expect(isConnectionPageSelected(fields)).toBe(expected);
  });
});
