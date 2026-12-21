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
  alloCompanyId: string | null;
}) =>
  new CoreApiClient().mutation({
    updateCompany: {
      __args: { id: companyId, data: { alloCompanyId } },
      id: true,
    },
  });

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
  constructor(private readonly alloApiService: AlloApiService) {}

  async findOrCreateAlloCompanyIdOrThrow({
    companyId,
    alloCompanyId: savedAlloCompanyId,
    company,
  }: {
    companyId: string;
    alloCompanyId: string | null;
    company: AlloCompany;
  }): Promise<string> {
    if (
      isNonEmptyString(savedAlloCompanyId) &&
      (await this.alloApiService.hasCompanyOrThrow(savedAlloCompanyId))
    ) {
      return savedAlloCompanyId;
    }

    const alloCompanyId =
      (await this.findUnclaimedAlloCompanyIdOrThrow({
        companyId,
        name: company.name,
      })) ?? (await this.alloApiService.createCompanyOrThrow(company));

    await saveAlloCompanyIdOrThrow({ companyId, alloCompanyId });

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

      await saveAlloCompanyIdOrThrow({ companyId, alloCompanyId: null });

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
