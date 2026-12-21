import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import {
  type AlloApiService,
  type AlloCompany,
} from 'src/logic-functions/services/allo-api.service';
import { AlloSyncError } from 'src/logic-functions/types/allo-sync-error';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';

type AlloCompanyUpdateOutcome = 'updated' | 'not-in-allo';

const saveAlloCompanyIdOrThrow = ({
  companyId,
  alloCompanyId,
}: {
  companyId: string;
  alloCompanyId: string;
}) =>
  new CoreApiClient().mutation({
    updateCompany: {
      __args: { id: companyId, data: { alloCompanyId } },
      id: true,
    },
  });

// Only while it still holds the deleted id, so an id a person push just saved stays
const forgetAlloCompanyIdOrThrow = ({
  companyId,
  alloCompanyId,
}: {
  companyId: string;
  alloCompanyId: string;
}) =>
  new CoreApiClient().mutation({
    updateCompanies: {
      __args: {
        filter: { id: { eq: companyId }, alloCompanyId: { eq: alloCompanyId } },
        data: { alloCompanyId: null },
      },
      id: true,
    },
  });

// Trashed companies keep their Allo company, so restoring one doesn't leave two companies on it
const isAlloCompanySavedForAnotherCompanyOrThrow = async ({
  companyId,
  alloCompanyId,
}: {
  companyId: string;
  alloCompanyId: string;
}): Promise<boolean> => {
  const { companies } = await new CoreApiClient().query({
    companies: {
      __args: {
        filter: {
          alloCompanyId: { eq: alloCompanyId },
          id: { neq: companyId },
          or: [
            { deletedAt: { is: 'NULL' } },
            { deletedAt: { is: 'NOT_NULL' } },
          ],
        },
        first: 1,
      },
      edges: { node: { id: true } },
    },
  });

  if (!isDefined(companies)) {
    throw new AlloSyncError({
      message: 'Companies query returned no connection',
    });
  }

  return companies.edges.length > 0;
};

export class AlloCompanyPushService {
  // A job reads its people before sending any, so a company created for one of them is only known here
  private readonly alloCompanyIdByCompanyId = new Map<string, string>();

  constructor(private readonly alloApiService: AlloApiService) {}

  async findOrCreateAlloCompanyIdOrThrow({
    companyId,
    alloCompanyId: readAlloCompanyId,
    company,
  }: {
    companyId: string;
    alloCompanyId: string | null;
    company: AlloCompany;
  }): Promise<string> {
    const savedAlloCompanyId =
      this.alloCompanyIdByCompanyId.get(companyId) ?? readAlloCompanyId;

    if (
      isNonEmptyString(savedAlloCompanyId) &&
      (await this.alloApiService.hasCompanyOrThrow(savedAlloCompanyId))
    ) {
      this.alloCompanyIdByCompanyId.set(companyId, savedAlloCompanyId);

      return savedAlloCompanyId;
    }

    const alloCompanyId =
      (await this.findUnclaimedAlloCompanyIdOrThrow({
        companyId,
        name: company.name,
      })) ?? (await this.alloApiService.createCompanyOrThrow(company));

    await saveAlloCompanyIdOrThrow({ companyId, alloCompanyId });
    this.alloCompanyIdByCompanyId.set(companyId, alloCompanyId);

    return alloCompanyId;
  }

  async updateAlloCompanyOrThrow({
    companyId,
    alloCompanyId,
    company,
  }: {
    companyId: string;
    alloCompanyId: string;
    company: Pick<AlloCompany, 'name' | 'website'>;
  }): Promise<AlloCompanyUpdateOutcome> {
    try {
      await this.alloApiService.updateCompanyOrThrow({
        alloCompanyId,
        company,
      });

      return 'updated';
    } catch (error) {
      if (!isAlloNotFoundError(error)) {
        throw error;
      }

      await forgetAlloCompanyIdOrThrow({ companyId, alloCompanyId });

      return 'not-in-allo';
    }
  }

  private async findUnclaimedAlloCompanyIdOrThrow({
    companyId,
    name,
  }: {
    companyId: string;
    name: string;
  }): Promise<string | null> {
    const alloCompanyIds =
      await this.alloApiService.findCompanyIdsByNameOrThrow(name);

    for (const alloCompanyId of alloCompanyIds) {
      if (
        !(await isAlloCompanySavedForAnotherCompanyOrThrow({
          companyId,
          alloCompanyId,
        }))
      ) {
        return alloCompanyId;
      }
    }

    return null;
  }
}
