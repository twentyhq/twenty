import { createManyOperationFactory } from 'test/integration/graphql/utils/create-many-operation-factory.util';
import { findManyOperationFactory } from 'test/integration/graphql/utils/find-many-operation-factory.util';
import { makeGraphqlApiRequest } from 'test/integration/graphql/utils/make-graphql-api-request.util';
import { deleteAllRecords } from 'test/integration/utils/delete-all-records';
import { compareTextValues } from 'twenty-shared/utils';

// Case, accents and punctuation are where database collations disagree, and where the
// frontend cache used to disagree with the server
const COMPANY_NAMES = [
  'KKR',
  'Kestrel',
  'kiwi',
  'Émile',
  'eclair',
  'Estée',
  'Ester',
  'La Mer',
  'Lab',
  'lamer',
  '_under',
  '1-800 Contacts',
  'Zoe',
  'Ångström',
];

const PAGE_SIZE = 2;

type CompanyNode = { id: string; name: string };

const fetchAllPages = async (
  orderByDirection: 'AscNullsLast' | 'DescNullsLast',
): Promise<string[][]> => {
  const pages: string[][] = [];
  let after: string | undefined;

  for (let pageIndex = 0; pageIndex <= COMPANY_NAMES.length; pageIndex++) {
    const response = await makeGraphqlApiRequest(
      findManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id name',
        orderBy: { name: orderByDirection },
        first: PAGE_SIZE,
        after,
      }),
    ).expect(200);

    const connection = response.body.data.companies;

    pages.push(
      connection.edges.map(({ node }: { node: CompanyNode }) => node.name),
    );

    if (!connection.pageInfo.hasNextPage) {
      return pages;
    }

    after = connection.pageInfo.endCursor;
  }

  throw new Error('Pagination did not end');
};

describe('Text ordering across pages', () => {
  beforeAll(async () => {
    await deleteAllRecords('company');

    await makeGraphqlApiRequest(
      createManyOperationFactory({
        objectMetadataSingularName: 'company',
        objectMetadataPluralName: 'companies',
        gqlFields: 'id name',
        data: COMPANY_NAMES.map((name) => ({ name })),
      }),
    ).expect(200);
  });

  afterAll(async () => {
    await deleteAllRecords('company');
  });

  it('should page text ascending in the order the frontend cache sorts it, without skipping or repeating rows', async () => {
    const pages = await fetchAllPages('AscNullsLast');

    expect(pages.length).toBeGreaterThan(1);
    expect(pages.flat()).toEqual([...COMPANY_NAMES].sort(compareTextValues));
  });

  it('should page text descending in the order the frontend cache sorts it, without skipping or repeating rows', async () => {
    const pages = await fetchAllPages('DescNullsLast');

    expect(pages.length).toBeGreaterThan(1);
    expect(pages.flat()).toEqual(
      [...COMPANY_NAMES].sort((nameA, nameB) =>
        compareTextValues(nameB, nameA),
      ),
    );
  });
});
