import { isNonEmptyArray, isString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';

type AlloIdTarget = 'person' | 'company';

type AlloIdSearch = { recordIds: string[]; alloIds: string[] };

type PersonNode = { alloContactId?: string | null };

type CompanyNode = { alloCompanyId?: string | null };

// Twenty's page limit: one id may sit on several records, so a short page could hide a taken id
const QUERY_MAX_RECORDS = 200;

// Trashed records keep their Allo id, so restoring one doesn't leave two records on it
const findOtherPeople = async ({ recordIds, alloIds }: AlloIdSearch) => {
  const { people } = await new CoreApiClient({ runAs: 'application' }).query({
    people: {
      __args: {
        filter: {
          alloContactId: { in: alloIds },
          not: { id: { in: recordIds } },
          or: [
            { deletedAt: { is: 'NULL' } },
            { deletedAt: { is: 'NOT_NULL' } },
          ],
        },
        first: QUERY_MAX_RECORDS,
      },
      edges: { node: { id: true, alloContactId: true } },
      pageInfo: { hasNextPage: true },
    },
  });

  return people;
};

const findOtherCompanies = async ({ recordIds, alloIds }: AlloIdSearch) => {
  const { companies } = await new CoreApiClient({ runAs: 'application' }).query(
    {
      companies: {
        __args: {
          filter: {
            alloCompanyId: { in: alloIds },
            not: { id: { in: recordIds } },
            or: [
              { deletedAt: { is: 'NULL' } },
              { deletedAt: { is: 'NOT_NULL' } },
            ],
          },
          first: QUERY_MAX_RECORDS,
        },
        edges: { node: { id: true, alloCompanyId: true } },
        pageInfo: { hasNextPage: true },
      },
    },
  );

  return companies;
};

const collectAlloIdsOrThrow = <TNode>({
  collection,
  connection,
  getAlloId,
}: {
  collection: 'people' | 'companies';
  connection:
    | { edges: { node: TNode }[]; pageInfo: { hasNextPage: boolean } }
    | null
    | undefined;
  getAlloId: (node: TNode) => string | null | undefined;
}): Set<string> => {
  if (!isDefined(connection)) {
    throw new AlloSyncError({
      message: `${collection} query returned no connection`,
    });
  }

  if (connection.pageInfo.hasNextPage) {
    throw new AlloSyncError({
      message: `More than ${QUERY_MAX_RECORDS} ${collection} share these Allo ids`,
    });
  }

  return new Set(
    connection.edges.map(({ node }) => getAlloId(node)).filter(isString),
  );
};

export const findAlloIdsSavedOnOtherRecordsOrThrow = async ({
  target,
  recordIds,
  alloIds,
}: AlloIdSearch & { target: AlloIdTarget }): Promise<Set<string>> => {
  if (!isNonEmptyArray(alloIds)) {
    return new Set();
  }

  if (target === 'person') {
    return collectAlloIdsOrThrow<PersonNode>({
      collection: 'people',
      connection: await findOtherPeople({ recordIds, alloIds }),
      getAlloId: ({ alloContactId }) => alloContactId,
    });
  }

  return collectAlloIdsOrThrow<CompanyNode>({
    collection: 'companies',
    connection: await findOtherCompanies({ recordIds, alloIds }),
    getAlloId: ({ alloCompanyId }) => alloCompanyId,
  });
};
