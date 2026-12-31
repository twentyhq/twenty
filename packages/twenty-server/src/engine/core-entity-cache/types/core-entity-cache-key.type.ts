import { type FlatApplicationAuthorization } from 'src/engine/core-modules/application/application-authorization/types/flat-application-authorization.type';
import { type MarketplaceAppDTO } from 'src/engine/core-modules/application/application-marketplace/dtos/marketplace-app.dto';
import { type FlatUserWorkspace } from 'src/engine/core-modules/user-workspace/types/flat-user-workspace.type';
import { type FlatUser } from 'src/engine/core-modules/user/types/flat-user.type';
import { type FlatWorkspace } from 'src/engine/core-modules/workspace/types/flat-workspace.type';

export type CoreEntityCacheDataMap = {
  workspaceEntity: FlatWorkspace;
  user: FlatUser;
  userWorkspaceEntity: FlatUserWorkspace;
  signingKeyPublicKey: string;
  marketplaceCatalog: Record<string, MarketplaceAppDTO>;
  applicationAuthorization: FlatApplicationAuthorization;
};

export type CoreEntityCacheKeyName = keyof CoreEntityCacheDataMap;

export const CORE_ENTITY_CACHE_KEYS: Record<CoreEntityCacheKeyName, string> = {
  workspaceEntity: 'workspace',
  user: 'user',
  userWorkspaceEntity: 'user-workspace',
  signingKeyPublicKey: 'signing-key-public-key',
  // Renamed when cached cards gained `categories`, so older entries are not read
  marketplaceCatalog: 'marketplace-catalog-v2',
  applicationAuthorization: 'application-authorization',
};
