import { getAppProviderByClassName } from 'test/integration/utils/get-app-provider-by-class-name.util';

import { type TwentyConfigService } from 'src/engine/core-modules/twenty-config/twenty-config.service';
import { type WorkspaceCacheKeyName } from 'src/engine/workspace-cache/types/workspace-cache-key.type';
import { getWorkspaceCacheVersion } from 'src/engine/workspace-cache/utils/get-workspace-cache-version.util';

export const getWorkspaceCacheDataKey = ({
  workspaceId,
  cacheKeyName,
}: {
  workspaceId: string;
  cacheKeyName: WorkspaceCacheKeyName;
}): string =>
  `${cacheKeyName}:${workspaceId}:data:${getWorkspaceCacheVersion(
    getAppProviderByClassName<TwentyConfigService>('TwentyConfigService'),
  )}`;
