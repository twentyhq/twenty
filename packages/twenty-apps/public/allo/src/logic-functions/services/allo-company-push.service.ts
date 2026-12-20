import { isNonEmptyString } from '@sniptt/guards';
import { kv } from 'twenty-sdk/logic-function';

import {
  type AlloApiService,
  type AlloCompany,
} from 'src/logic-functions/services/allo-api.service';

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
    const idKey = `allo-company-id:${connectedAccountId}:${companyId}`;
    const storedAlloCompanyId = await kv.get<string>(idKey);

    if (isNonEmptyString(storedAlloCompanyId)) {
      return storedAlloCompanyId;
    }

    const alloCompanyId =
      (await this.findUnclaimedAlloCompanyIdOrThrow({
        companyId,
        name: company.name,
      })) ?? (await alloApiService.createCompanyOrThrow(company));

    await kv.set(this.getOwnerKey(alloCompanyId), companyId);
    await kv.set(idKey, alloCompanyId);

    return alloCompanyId;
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
      const ownerId = await kv.get<string>(this.getOwnerKey(alloCompanyId));

      if (!isNonEmptyString(ownerId) || ownerId === companyId) {
        return alloCompanyId;
      }
    }

    return null;
  }

  private getOwnerKey(alloCompanyId: string): string {
    return `allo-company-owner:${this.connection.connectedAccountId}:${alloCompanyId}`;
  }
}
