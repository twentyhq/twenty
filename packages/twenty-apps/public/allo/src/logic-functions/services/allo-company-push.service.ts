import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import {
  type AlloApiService,
  type AlloCompany,
} from 'src/logic-functions/services/allo-api.service';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { findAlloIdsSavedOnOtherRecordsOrThrow } from 'src/logic-functions/utils/find-allo-ids-saved-on-other-records-or-throw.util';

type AlloCompanyUpdateOutcome = 'updated' | 'not-in-allo';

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

const saveAlloCompanyIdOrThrow = ({
  companyId,
  alloCompanyId,
}: {
  companyId: string;
  alloCompanyId: string;
}) =>
  new CoreApiClient().mutation({
    updateCompanies: {
      __args: { filter: { id: { eq: companyId } }, data: { alloCompanyId } },
      id: true,
    },
  });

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
    const knownAlloCompanyId = this.alloCompanyIdByCompanyId.get(companyId);

    if (isDefined(knownAlloCompanyId)) {
      return knownAlloCompanyId;
    }

    if (
      isNonEmptyString(readAlloCompanyId) &&
      (await this.alloApiService.hasCompanyOrThrow(readAlloCompanyId))
    ) {
      this.alloCompanyIdByCompanyId.set(companyId, readAlloCompanyId);

      return readAlloCompanyId;
    }

    const alloCompanyId =
      (await this.findUnclaimedAlloCompanyIdOrThrow({
        companyId,
        name: company.name,
      })) ?? (await this.alloApiService.createCompanyOrThrow(company));

    // Saved at once, unlike contacts: another job may look for this company by name meanwhile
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
    const alloCompanyIdsTakenInThisJob = new Set(
      [...this.alloCompanyIdByCompanyId]
        .filter(([otherCompanyId]) => otherCompanyId !== companyId)
        .map(([, otherAlloCompanyId]) => otherAlloCompanyId),
    );
    const alloCompanyIdsTakenInTwenty =
      await findAlloIdsSavedOnOtherRecordsOrThrow({
        target: 'company',
        recordIds: [companyId],
        alloIds: alloCompanyIds,
      });

    return (
      alloCompanyIds.find(
        (alloCompanyId) =>
          !alloCompanyIdsTakenInThisJob.has(alloCompanyId) &&
          !alloCompanyIdsTakenInTwenty.has(alloCompanyId),
      ) ?? null
    );
  }
}
