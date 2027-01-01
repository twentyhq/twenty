import { Injectable } from '@nestjs/common';

import { type ItemPermissionFlagType } from 'twenty-shared/application';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { buildPermissionFlagDeniedException } from 'src/engine/guards/utils/build-permission-flag-denied-exception.util';
import { type PrivatableEntity } from 'src/engine/permissions/metadata-permissions/types/privatable-entity.type';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';

@Injectable()
export class MetadataPublicationService {
  constructor(
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  // Endpoints only require the right to create a private item, so whatever makes one public has to call this
  async assertCanBecomePublicOrThrow({
    from,
    to,
    createPermissionFlag,
    authContext,
  }: {
    from: Pick<PrivatableEntity, 'isPrivate'> | undefined;
    to: Pick<PrivatableEntity, 'isPrivate'>;
    createPermissionFlag: ItemPermissionFlagType;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<void> {
    if (to.isPrivate || from?.isPrivate === false) {
      return;
    }

    if (
      !(await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: createPermissionFlag,
      }))
    ) {
      throw buildPermissionFlagDeniedException();
    }
  }
}
