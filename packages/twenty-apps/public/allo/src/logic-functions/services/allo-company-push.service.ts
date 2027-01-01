import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import {
  type AlloApiService,
  type AlloCompany,
} from 'src/logic-functions/services/allo-api.service';
import { findAlloIdsSavedOnOtherRecordsOrThrow } from 'src/logic-functions/utils/find-allo-ids-saved-on-other-records-or-throw.util';
import { isAlloNotFoundError } from 'src/logic-functions/utils/is-allo-not-found-error.util';
import { isAlloRecordRefusedError } from 'src/logic-functions/utils/is-allo-record-refused-error.util';
import { toErrorMessage } from 'src/logic-functions/utils/to-error-message.util';

type AlloCompanyUpdateOutcome = 'updated' | 'not-in-allo';

type AlloCompanyUpdate = {
  companyId: string;
  alloCompanyId: string;
  company: Pick<AlloCompany, 'name' | 'website'>;
};

const setAlloCompanyIdOrThrow = ({
  filter,
  alloCompanyId,
}: {
  filter: Record<string, { eq: string }>;
  alloCompanyId: string | null;
}) =>
  new CoreApiClient({ runAs: 'application' }).mutation({
    updateCompanies: {
      __args: { filter, data: { alloCompanyId } },
      id: true,
    },
  });

export class AlloCompanyPushService {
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
      (await this.updateAlloCompanyUnlessRefusedOrThrow({
        companyId,
        alloCompanyId: readAlloCompanyId,
        company,
      })) !== 'not-in-allo'
    ) {
      this.alloCompanyIdByCompanyId.set(companyId, readAlloCompanyId);

      return readAlloCompanyId;
    }

    const alloCompanyId =
      (await this.findUnclaimedAlloCompanyIdOrThrow({
        companyId,
        name: company.name,
      })) ?? (await this.alloApiService.createCompanyOrThrow(company));

    await setAlloCompanyIdOrThrow({
      filter: { id: { eq: companyId } },
      alloCompanyId,
    });
    this.alloCompanyIdByCompanyId.set(companyId, alloCompanyId);

    return alloCompanyId;
  }

  async updateAlloCompanyOrThrow({
    companyId,
    alloCompanyId,
    company,
  }: AlloCompanyUpdate): Promise<AlloCompanyUpdateOutcome> {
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

      await setAlloCompanyIdOrThrow({
        filter: { id: { eq: companyId }, alloCompanyId: { eq: alloCompanyId } },
        alloCompanyId: null,
      });

      return 'not-in-allo';
    }
  }

  // A refused edit leaves the company in Allo, so people can still be filed on it
  private async updateAlloCompanyUnlessRefusedOrThrow(
    update: AlloCompanyUpdate,
  ): Promise<AlloCompanyUpdateOutcome | 'refused'> {
    try {
      return await this.updateAlloCompanyOrThrow(update);
    } catch (error) {
      if (!isAlloRecordRefusedError(error)) {
        throw error;
      }

      console.error(
        `[allo] Allo refused the update of company ${update.companyId}: ${toErrorMessage(error)}`,
      );

      return 'refused';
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
