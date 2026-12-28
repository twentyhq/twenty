import { Injectable } from '@nestjs/common';

import { type ItemPermissionFlagType } from 'twenty-shared/application';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { SHAREABLE_ITEM_PERMISSION_FLAGS } from 'src/engine/permissions/metadata-permissions/constants/shareable-item-permission-flags.constant';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { type VisibilityCandidate } from 'src/engine/permissions/metadata-permissions/types/visibility-candidate.type';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class ItemAccessService {
  constructor(
    private readonly metadataVisibilityService: MetadataVisibilityService,
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  async buildIsPermittedToCaller<TMetadataName extends PrivatableMetadataName>({
    workspaceId,
    metadataName,
    permissionFlag,
    authContext = workspaceAuthContextStorage.getStore(),
  }: {
    workspaceId: string;
    metadataName: TMetadataName;
    permissionFlag: Extract<
      ItemPermissionFlagType,
      `${TMetadataName}.${string}`
    >;
    authContext?: WorkspaceAuthContext;
  }): Promise<(item: VisibilityCandidate) => boolean> {
    const isPermittedByRole =
      await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag,
      });

    if (!isPermittedByRole) {
      return () => false;
    }

    if (SHAREABLE_ITEM_PERMISSION_FLAGS.includes(permissionFlag)) {
      return this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId,
        metadataName,
        authContext,
      });
    }

    return (item) =>
      isPrivatableEntityVisibleToCaller({
        privatableEntity: item,
        authContext,
        universalIdentifiersSharedWithCaller: new Set(),
      });
  }
}
