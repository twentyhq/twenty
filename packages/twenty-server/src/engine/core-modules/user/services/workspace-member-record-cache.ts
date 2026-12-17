import { randomUUID } from 'crypto';

import DataLoader from 'dataloader';
import { isDefined } from 'twenty-shared/utils';

import { type CacheStorageService } from 'src/engine/core-modules/cache-storage/services/cache-storage.service';
import { type FlatWorkspaceMemberMaps } from 'src/engine/core-modules/user/types/flat-workspace-member-maps.type';
import { type FlatWorkspaceMember } from 'src/engine/core-modules/user/types/flat-workspace-member.type';
import { WORKSPACE_CACHE_TTL_MS } from 'src/engine/workspace-cache/constants/workspace-cache-ttl-ms.constant';

export const workspaceMemberVersionKey = (
  workspaceId: string,
  memberId: string,
) => `workspaceMember:${workspaceId}:${memberId}`;

export class WorkspaceMemberRecordCache {
  private readonly records = new Map<
    string,
    { version: string; member: FlatWorkspaceMember }
  >();

  constructor(
    private readonly workspaceId: string,
    private readonly storage: Pick<CacheStorageService, 'mget' | 'msetAndMdel'>,
    private readonly load: (ids: string[]) => Promise<FlatWorkspaceMember[]>,
    private readonly identities: FlatWorkspaceMemberMaps['byId'],
  ) {}

  private readonly loader = new DataLoader<
    string,
    FlatWorkspaceMember | undefined
  >(
    async (keys) => {
      const ids = [...new Set(keys)];
      const versionKeys = ids.map((id) =>
        workspaceMemberVersionKey(this.workspaceId, id),
      );
      const versions = await this.storage.mget<string>(versionKeys);
      const result = new Map<string, FlatWorkspaceMember>();
      const missing = new Map<string, string>();
      const entries: { key: string; value: string; ttl: number }[] = [];

      ids.forEach((id, index) => {
        const version = versions[index];
        const cached = this.records.get(id);

        if (isDefined(cached) && cached.version === version) {
          result.set(id, cached.member);
          return;
        }

        const nextVersion = version ?? randomUUID();
        if (!isDefined(version)) {
          entries.push({
            key: versionKeys[index],
            value: nextVersion,
            ttl: WORKSPACE_CACHE_TTL_MS,
          });
        }
        missing.set(id, nextVersion);
      });

      // Initialize a missing version before querying, so concurrent writes supersede this read.
      if (entries.length > 0) {
        await this.storage.msetAndMdel({ entries, keysToDelete: [] });
      }
      if (missing.size > 0) {
        for (const member of await this.load([...missing.keys()])) {
          const version = missing.get(member.id);

          if (
            isDefined(version) &&
            this.identities[member.id]?.userId === member.userId
          ) {
            this.records.set(member.id, { version, member });
            result.set(member.id, member);
          }
        }
      }

      return keys.map((id) => result.get(id));
    },
    { cache: false, maxBatchSize: 500 },
  );

  get(id: string) {
    return isDefined(this.identities[id]?.userId)
      ? this.loader.load(id)
      : Promise.resolve(undefined);
  }

  async getMany(
    ids: string[],
  ): Promise<Partial<Record<string, FlatWorkspaceMember>>> {
    const members = await Promise.all(
      [...new Set(ids)].map((id) => this.get(id)),
    );

    return Object.fromEntries(
      members.filter(isDefined).map((member) => [member.id, member]),
    );
  }
}
