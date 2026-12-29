import { isNonEmptyString } from '@sniptt/guards';
import { CoreApiClient } from 'twenty-client-sdk/core';
import { isDefined } from 'twenty-sdk/utils';

import { AircallCallSyncError } from 'src/logic-functions/types/aircall-call-sync-error';

const escapeLikePattern = (value: string): string =>
  value.replace(/[\\%_]/g, '\\$&');

export class AircallTeammateMatchingService {
  private readonly coreApiClient = new CoreApiClient();

  async findWorkspaceMemberIdByEmailOrThrow(
    email: string | null,
  ): Promise<string | null> {
    if (!isNonEmptyString(email)) {
      return null;
    }

    const { workspaceMembers } = await this.coreApiClient.query({
      workspaceMembers: {
        __args: {
          filter: { userEmail: { ilike: escapeLikePattern(email.trim()) } },
          first: 1,
        },
        edges: { node: { id: true } },
      },
    });

    if (!isDefined(workspaceMembers)) {
      throw new AircallCallSyncError({
        message: 'Workspace members query returned no connection',
      });
    }

    return workspaceMembers.edges[0]?.node.id ?? null;
  }
}
