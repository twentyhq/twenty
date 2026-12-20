import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import {
  type AlloApiService,
  type AlloCompany,
} from 'src/logic-functions/services/allo-api.service';
import { getAlloCompanyIdKey } from 'src/logic-functions/utils/get-allo-company-id-key.util';
import { getAlloCompanyOwnerKey } from 'src/logic-functions/utils/get-allo-company-owner-key.util';

export class AlloCompanyPushService {
  constructor(
    private readonly connection: {
      connectedAccountId: string;
      alloApiService: AlloApiService;
    },
  ) {}

  async findOrCreateAlloCompanyIdOrThrow({
    companyId,
    company,
  }: {
    companyId: string;
    company: AlloCompany;
  }): Promise<string> {
    const { connectedAccountId, alloApiService } = this.connection;
    const idKey = getAlloCompanyIdKey({ connectedAccountId, companyId });
    const storedAlloCompanyId = await kv.get<string>(idKey);

    if (isNonEmptyString(storedAlloCompanyId)) {
      return storedAlloCompanyId;
    }

    const alloCompanyId =
      (await this.findUnclaimedAlloCompanyIdOrThrow({
        companyId,
        name: company.name,
      })) ?? (await alloApiService.createCompanyOrThrow(company));

    await kv.set(
      getAlloCompanyOwnerKey({ connectedAccountId, alloCompanyId }),
      companyId,
    );
    await kv.set(idKey, alloCompanyId);

    return alloCompanyId;
  }

  async forgetAlloCompanyOrThrow(companyId: string): Promise<void> {
    await kv.delete(
      getAlloCompanyIdKey({
        connectedAccountId: this.connection.connectedAccountId,
        companyId,
      }),
    );
  }

  // A company saved by hand in Allo is reused, but never one another Twenty company was pushed to
  private async findUnclaimedAlloCompanyIdOrThrow({
    companyId,
    name,
  }: {
    companyId: string;
    name: string;
  }): Promise<string | null> {
    const alloCompanyIds =
      await this.connection.alloApiService.findCompanyIdsByNameOrThrow(name);

    for (const alloCompanyId of alloCompanyIds) {
      const ownerId = await kv.get<string>(
        getAlloCompanyOwnerKey({
          connectedAccountId: this.connection.connectedAccountId,
          alloCompanyId,
        }),
      );

      if (!isNonEmptyString(ownerId) || ownerId === companyId) {
        return alloCompanyId;
      }
    }

    return null;
  }
}
