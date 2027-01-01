import { Injectable } from '@nestjs/common';

import {
  type ItemPermissionFlagType,
  type TwentyPermissionFlag,
} from 'twenty-shared/application';
import { isDefined } from 'twenty-shared/utils';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { type PrivatableMetadataName } from 'src/engine/permissions/metadata-permissions/types/privatable-metadata-name.type';
import { type ItemPermissionFlagPrefix } from 'src/engine/permissions/metadata-permissions/types/item-permission-flag-prefix.type';
import { type VisibilityCandidate } from 'src/engine/permissions/metadata-permissions/types/visibility-candidate.type';
import { isPrivatableEntityOwnedByCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-owned-by-caller.util';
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
      `${ItemPermissionFlagPrefix<TMetadataName>}.${string}`
    >;
    authContext?: WorkspaceAuthContext;
  }): Promise<(item: VisibilityCandidate) => boolean> {
    const [
      isPermittedByRole,
      isWithinLimits,
      universalIdentifiersSharedWithCaller,
    ] = await Promise.all([
      this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag,
      }),
      this.settingPermissionsService.isPermissionFlagWithinLimits({
        authContext,
        permissionFlag,
      }),
      this.metadataVisibilityService.findUniversalIdentifiersSharedWithCaller({
        workspaceId,
        permissionFlag,
        authContext,
      }),
    ]);

    return (item) => {
      const isOwnedByCaller = isPrivatableEntityOwnedByCaller({
        privatableEntity: item,
        authContext,
      });
      // Creators choose who an item is shared with, so a share never adds to their own access
      const isSharedWithCaller =
        !isOwnedByCaller &&
        universalIdentifiersSharedWithCaller.has(item.universalIdentifier);

      return (
        isWithinLimits &&
        (isSharedWithCaller ||
          (item.isPrivate ? isOwnedByCaller : isPermittedByRole))
      );
    };
  }

  async hasPermissionFlagOnEveryItem({
    authContext,
    permissionFlag,
  }: {
    authContext: WorkspaceAuthContext | undefined;
    permissionFlag: TwentyPermissionFlag;
  }): Promise<boolean> {
    return this.settingPermissionsService.hasPermissionFlag({
      authContext,
      permissionFlag,
    });
  }

  async hasPermissionFlagOnAnyItem({
    authContext,
    permissionFlag,
  }: {
    authContext: WorkspaceAuthContext | undefined;
    permissionFlag: TwentyPermissionFlag;
  }): Promise<boolean> {
    if (
      await this.hasPermissionFlagOnEveryItem({ authContext, permissionFlag })
    ) {
      return true;
    }

    if (!isDefined(authContext)) {
      return false;
    }

    const [isWithinLimits, universalIdentifiersSharedWithCaller] =
      await Promise.all([
        this.settingPermissionsService.isPermissionFlagWithinLimits({
          authContext,
          permissionFlag,
        }),
        this.metadataVisibilityService.findUniversalIdentifiersSharedWithCaller(
          {
            workspaceId: authContext.workspace.id,
            permissionFlag,
            authContext,
          },
        ),
      ]);

    return isWithinLimits && universalIdentifiersSharedWithCaller.size > 0;
  }
}
