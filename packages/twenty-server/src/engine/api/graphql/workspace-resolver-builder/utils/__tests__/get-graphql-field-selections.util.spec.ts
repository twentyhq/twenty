import {
  Kind,
  parse,
  type FieldNode,
  type FragmentDefinitionNode,
  type OperationDefinitionNode,
} from 'graphql';

import { getGraphqlFieldSelections } from 'src/engine/api/graphql/workspace-resolver-builder/utils/get-graphql-field-selections.util';

const getNodeSelections = ({
  query,
  variableValues = {},
}: {
  query: string;
  variableValues?: Record<string, unknown>;
}) => {
  const document = parse(query);
  const [operation, ...fragments] = document.definitions;

  if (operation.kind !== Kind.OPERATION_DEFINITION) {
    throw new Error('Expected an operation first');
  }

  const [rootField] = operation.selectionSet.selections;

  if (rootField.kind !== Kind.FIELD) {
    throw new Error('Expected a root field');
  }

  const [edges] = getGraphqlFieldSelections({
    fieldNodes: [rootField],
    fragments: Object.fromEntries(
      fragments
        .filter(
          (definition): definition is FragmentDefinitionNode =>
            definition.kind === Kind.FRAGMENT_DEFINITION,
        )
        .map((fragment) => [fragment.name.value, fragment]),
    ),
    variableValues,
  });

  return edges.selections[0].selections;
};

describe('getGraphqlFieldSelections', () => {
  it('keeps each alias as its own selection with its field name and arguments', () => {
    expect(
      getNodeSelections({
        query: `
        query {
          companies {
            edges {
              node {
                label: name
                firstPerson: people(first: 1) { totalCount }
                people { totalCount }
              }
            }
          }
        }
      `,
      }),
    ).toEqual([
      {
        responseKey: 'label',
        fieldName: 'name',
        arguments: {},
        selections: [],
      },
      {
        responseKey: 'firstPerson',
        fieldName: 'people',
        arguments: { first: 1 },
        selections: [
          {
            responseKey: 'totalCount',
            fieldName: 'totalCount',
            arguments: {},
            selections: [],
          },
        ],
      },
      {
        responseKey: 'people',
        fieldName: 'people',
        arguments: {},
        selections: [
          {
            responseKey: 'totalCount',
            fieldName: 'totalCount',
            arguments: {},
            selections: [],
          },
        ],
      },
    ]);
  });

  it('merges selections sharing a response key across fragments', () => {
    const [scoped] = getNodeSelections({
      query: `
      query {
        companies {
          edges {
            node {
              scoped: people(first: 1) { totalCount }
              ...CompanyPeople
            }
          }
        }
      }

      fragment CompanyPeople on Company {
        scoped: people(first: 1) { edges { node { id } } }
      }
    `,
    });

    expect(scoped.responseKey).toBe('scoped');
    expect(scoped.selections.map(({ responseKey }) => responseKey)).toEqual([
      'totalCount',
      'edges',
    ]);
  });

  it.each([
    ['another field', 'label: name label: id'],
    [
      'other arguments',
      'scoped: people(first: 1) { totalCount } scoped: people(first: 2) { totalCount }',
    ],
  ])('rejects a response key that names %s', (_, conflictingFields) => {
    expect(() =>
      getNodeSelections({
        query: `query { companies { edges { node { ${conflictingFields} } } } }`,
      }),
    ).toThrow(/^Fields "(label|scoped)" conflict/);
  });

  it('rejects a spread of an unknown fragment', () => {
    expect(() =>
      getNodeSelections({
        query: 'query { companies { edges { node { ...missingFields } } } }',
      }),
    ).toThrow('Unknown fragment "missingFields"');
  });

  it('honours skip and include', () => {
    expect(
      getNodeSelections({
        query: `query ($withName: Boolean!) {
          companies { edges { node { id name @include(if: $withName) } } }
        }`,
        variableValues: { withName: false },
      }).map(({ responseKey }) => responseKey),
    ).toEqual(['id']);
  });

  it('collects a fragment spread several times into the same selection once', () => {
    const [operation, ...fragments] = parse(`
      query { companies { id ...Fields0 ...Fields0 } }
      fragment Fields0 on Company { ...Fields1 ...Fields1 }
      fragment Fields1 on Company { ...Fields2 ...Fields2 }
      fragment Fields2 on Company { name id }
    `).definitions;
    const collectedFragmentNames: string[] = [];
    const fragmentsByName = Object.fromEntries(
      (fragments as FragmentDefinitionNode[]).map((fragment) => [
        fragment.name.value,
        {
          ...fragment,
          get selectionSet() {
            collectedFragmentNames.push(fragment.name.value);

            return fragment.selectionSet;
          },
        },
      ]),
    );

    const selections = getGraphqlFieldSelections({
      fieldNodes: (operation as OperationDefinitionNode).selectionSet
        .selections as FieldNode[],
      fragments: fragmentsByName,
      variableValues: {},
    });

    expect(selections.map(({ responseKey }) => responseKey)).toEqual([
      'id',
      'name',
    ]);
    expect(collectedFragmentNames).toEqual(['Fields0', 'Fields1', 'Fields2']);
  });

  it('collects a fragment again under each alias', () => {
    const selections = getNodeSelections({
      query: `
        query {
          companies {
            edges {
              node {
                first: accountOwner { ...MemberFields }
                second: accountOwner { ...MemberFields }
              }
            }
          }
        }

        fragment MemberFields on WorkspaceMember { id }
      `,
    });

    expect(
      selections.map(({ responseKey, selections: nestedSelections }) => [
        responseKey,
        nestedSelections.map((selection) => selection.responseKey),
      ]),
    ).toEqual([
      ['first', ['id']],
      ['second', ['id']],
    ]);
  });

  it.each([
    ['skipped first', '...Fields @skip(if: $flag) ...Fields'],
    ['skipped last', '...Fields ...Fields @include(if: $notFlag)'],
  ])(
    'collects a repeated fragment when only one spread is %s',
    (_, repeatedSpreads) => {
      expect(
        getNodeSelections({
          query: `
            query ($flag: Boolean!, $notFlag: Boolean!) {
              companies { edges { node { ${repeatedSpreads} } } }
            }

            fragment Fields on Company { id name }
          `,
          variableValues: { flag: true, notFlag: false },
        }).map(({ responseKey }) => responseKey),
      ).toEqual(['id', 'name']);
    },
  );

  it('rejects conflicting fields around a repeated fragment', () => {
    expect(() =>
      getNodeSelections({
        query: `
          query { companies { edges { node { ...Fields label: id ...Fields } } } }

          fragment Fields on Company { label: name }
        `,
      }),
    ).toThrow(/^Fields "label" conflict/);
  });

  it.each([
    ['itself', 'fragment First on Company { id ...First }'],
    [
      'another fragment',
      'fragment First on Company { ...Second } fragment Second on Company { ...First }',
    ],
    [
      'a nested field',
      'fragment First on Company { accountOwner { ...First } }',
    ],
  ])('rejects a fragment cycle through %s', (_, fragments) => {
    expect(() =>
      getNodeSelections({
        query: `query { companies { edges { node { ...First } } } } ${fragments}`,
      }),
    ).toThrow('Fragment cycle detected: "First"');
  });

  it('ignores a selection under __typename', () => {
    expect(
      getNodeSelections({
        query: 'query { companies { edges { node { __typename { id } } } } }',
      }),
    ).toEqual([
      {
        responseKey: '__typename',
        fieldName: '__typename',
        arguments: {},
        selections: [],
      },
    ]);
  });
});
