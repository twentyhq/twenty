import { Injectable } from '@nestjs/common';

import { ItemPermissionFlag } from 'twenty-shared/constants';
import { isDefined, isRecordTableWidgetViewType } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { type ViewPermissionFlag } from 'src/engine/metadata-modules/view/types/view-permission-flag.type';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import {
  ViewException,
  ViewExceptionCode,
  ViewExceptionMessageKey,
  generateViewExceptionMessage,
  generateViewUserFriendlyExceptionMessage,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { ItemAccessService } from 'src/engine/permissions/metadata-permissions/services/item-access.service';
import { MetadataVisibilityService } from 'src/engine/permissions/metadata-permissions/services/metadata-visibility.service';
import { type VisibilityCandidate } from 'src/engine/permissions/metadata-permissions/types/visibility-candidate.type';

@Injectable()
export class ViewAccessService {
  constructor(
    private readonly viewService: ViewService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly itemAccessService: ItemAccessService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async canUserModifyView({
    viewId,
    authContext,
    permissionFlag,
    nextIsPrivate,
  }: {
    viewId: string | null;
    authContext: WorkspaceAuthContext;
    permissionFlag: ViewPermissionFlag;
    nextIsPrivate?: boolean;
  }): Promise<boolean> {
    // A missing view or child entity is let through so the service throws
    // its entity-specific NOT_FOUND error instead of a generic one
    if (!viewId) {
      return true;
    }

    const view = await this.findViewVisibleToCaller({ viewId, authContext });

    if (!isDefined(view)) {
      return true;
    }

    await this.assertCanModifyViewOrThrow({
      view,
      authContext,
      permissionFlag,
      nextIsPrivate,
    });

    return true;
  }

  async canUserCreateView({
    isPrivate,
    authContext,
  }: {
    isPrivate: boolean;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<boolean> {
    const hasPermission = isPrivate
      ? await this.canOwnPrivateView(authContext)
      : await this.settingPermissionsService.hasPermissionFlag({
          authContext,
          permissionFlag: ItemPermissionFlag.VIEW_CREATE,
        });

    if (!hasPermission) {
      this.throwPermissionDenied(
        ViewExceptionMessageKey.VIEW_CREATE_PERMISSION_DENIED,
      );
    }

    return true;
  }

  async findModifiableViewOrThrow({
    viewId,
    authContext,
    permissionFlag,
    isPagePermissionEnoughForWidgetView,
    nextIsPrivate,
  }: {
    viewId: string;
    authContext: WorkspaceAuthContext | undefined;
    permissionFlag: ViewPermissionFlag;
    // A widget view is part of its page layout, as upsertViewWidget treats it
    isPagePermissionEnoughForWidgetView?: (view: ViewDTO) => Promise<boolean>;
    nextIsPrivate?: boolean;
  }): Promise<ViewDTO> {
    if (!isDefined(authContext)) {
      this.throwPermissionDenied(
        ViewExceptionMessageKey.VIEW_MODIFY_PERMISSION_DENIED,
      );
    }

    const view = await this.findViewVisibleToCaller({ viewId, authContext });

    if (!isDefined(view)) {
      throw new ViewException(
        `View with id ${viewId} not found`,
        ViewExceptionCode.VIEW_NOT_FOUND,
      );
    }

    if (
      isDefined(isPagePermissionEnoughForWidgetView) &&
      isRecordTableWidgetViewType(view.type) &&
      (await isPagePermissionEnoughForWidgetView(view))
    ) {
      return view;
    }

    await this.assertCanModifyViewOrThrow({
      view,
      authContext,
      permissionFlag,
      nextIsPrivate,
    });

    return view;
  }

  private async findViewVisibleToCaller({
    viewId,
    authContext,
  }: {
    viewId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<ViewDTO | undefined> {
    const workspaceId = authContext.workspace.id;
    const view = await this.viewService.findById(viewId, workspaceId);
    const isVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId,
        metadataName: 'view',
        authContext,
      });

    return isDefined(view) && isVisibleToCaller(view) ? view : undefined;
  }

  private async canOwnPrivateView(
    authContext: WorkspaceAuthContext | undefined,
  ): Promise<boolean> {
    return (
      isDefined(getUserWorkspaceIdFromAuthContext(authContext)) &&
      (await this.settingPermissionsService.isPermissionFlagWithinLimits({
        authContext,
        permissionFlag: ItemPermissionFlag.VIEW_CREATE,
      }))
    );
  }

  private async assertCanModifyViewOrThrow({
    view,
    authContext,
    permissionFlag,
    nextIsPrivate,
  }: {
    view: VisibilityCandidate;
    authContext: WorkspaceAuthContext;
    permissionFlag: ViewPermissionFlag;
    nextIsPrivate?: boolean;
  }): Promise<void> {
    const isPermittedToCaller =
      await this.itemAccessService.buildIsPermittedToCaller({
        workspaceId: authContext.workspace.id,
        metadataName: 'view',
        permissionFlag,
        authContext,
      });

    const isBecomingPublic = view.isPrivate && nextIsPrivate === false;

    // Publishing an unlisted view creates a workspace view
    const hasPermission =
      isPermittedToCaller(view) &&
      (!isBecomingPublic ||
        (await this.settingPermissionsService.hasPermissionFlag({
          authContext,
          permissionFlag: ItemPermissionFlag.VIEW_CREATE,
        })));

    if (!hasPermission) {
      this.throwPermissionDenied(
        ViewExceptionMessageKey.VIEW_MODIFY_PERMISSION_DENIED,
      );
    }
  }

  private throwPermissionDenied(
    messageKey:
      | ViewExceptionMessageKey.VIEW_CREATE_PERMISSION_DENIED
      | ViewExceptionMessageKey.VIEW_MODIFY_PERMISSION_DENIED,
  ): never {
    throw new ViewException(
      generateViewExceptionMessage(messageKey),
      ViewExceptionCode[messageKey],
      {
        userFriendlyMessage:
          generateViewUserFriendlyExceptionMessage(messageKey),
      },
    );
  }
}
