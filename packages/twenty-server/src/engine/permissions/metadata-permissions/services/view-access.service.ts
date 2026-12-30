import { Injectable } from '@nestjs/common';

import {
  ItemPermissionFlag,
  PermissionFlagType,
} from 'twenty-shared/constants';
import { isDefined, isRecordTableWidgetViewType } from 'twenty-shared/utils';

import { type WorkspaceAuthContext } from 'src/engine/core-modules/auth/types/workspace-auth-context.type';
import { getUserWorkspaceIdFromAuthContext } from 'src/engine/core-modules/auth/utils/get-user-workspace-id-from-auth-context.util';
import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { ViewEntityLookupService } from 'src/engine/metadata-modules/view/services/view-entity-lookup.service';
import { type ViewPermissionFlag } from 'src/engine/metadata-modules/view/types/view-permission-flag.type';
import { type ViewChildEntityKind } from 'src/engine/metadata-modules/view/types/view-permissions.type';
import { type ViewCallerPermissionsDTO } from 'src/engine/metadata-modules/view/dtos/view-caller-permissions.dto';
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
import { isPrivatableEntityOwnedByCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-owned-by-caller.util';

@Injectable()
export class ViewAccessService {
  constructor(
    private readonly viewService: ViewService,
    private readonly viewEntityLookupService: ViewEntityLookupService,
    private readonly settingPermissionsService: SettingPermissionsService,
    private readonly itemAccessService: ItemAccessService,
    private readonly metadataVisibilityService: MetadataVisibilityService,
  ) {}

  async findCallerPermissions({
    view,
    workspaceId,
    authContext,
  }: {
    view: VisibilityCandidate;
    workspaceId: string;
    authContext: WorkspaceAuthContext;
  }): Promise<ViewCallerPermissionsDTO> {
    const buildIsPermitted = (permissionFlag: ViewPermissionFlag) =>
      this.itemAccessService.buildIsPermittedToCaller({
        workspaceId,
        metadataName: 'view',
        permissionFlag,
        authContext,
      });
    const [isUpdatable, isDeletable] = await Promise.all([
      buildIsPermitted(ItemPermissionFlag.VIEW_UPDATE),
      buildIsPermitted(ItemPermissionFlag.VIEW_DELETE),
    ]);

    return {
      canUpdate: isUpdatable(view),
      canDelete: isDeletable(view),
      canShare: isPrivatableEntityOwnedByCaller({
        privatableEntity: view,
        authContext,
      }),
    };
  }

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

    const view = await this.viewService.findById(
      viewId,
      authContext.workspace.id,
    );

    const isVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId: authContext.workspace.id,
        metadataName: 'view',
        authContext,
      });

    if (!isDefined(view) || !isVisibleToCaller(view)) {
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
      this.throwCreatePermissionDenied();
    }

    return true;
  }

  async findModifiableViewOrThrow({
    viewId,
    authContext,
    permissionFlag,
    isLayoutsPermissionEnoughForWidgetView,
    nextIsPrivate,
  }: {
    viewId: string;
    authContext: WorkspaceAuthContext | undefined;
    permissionFlag: ViewPermissionFlag;
    // A widget view is part of its page layout, as upsertViewWidget treats it
    isLayoutsPermissionEnoughForWidgetView?: (
      view: ViewDTO,
    ) => Promise<boolean>;
    nextIsPrivate?: boolean;
  }): Promise<ViewDTO> {
    if (!isDefined(authContext)) {
      this.throwModifyPermissionDenied();
    }

    const view = await this.viewService.findById(
      viewId,
      authContext.workspace.id,
    );

    const isVisibleToCaller =
      await this.metadataVisibilityService.buildIsVisibleToCaller({
        workspaceId: authContext.workspace.id,
        metadataName: 'view',
        authContext,
      });

    if (!isDefined(view) || !isVisibleToCaller(view)) {
      throw new ViewException(
        `View with id ${viewId} not found`,
        ViewExceptionCode.VIEW_NOT_FOUND,
      );
    }

    if (
      isDefined(isLayoutsPermissionEnoughForWidgetView) &&
      isRecordTableWidgetViewType(view.type) &&
      (await this.settingPermissionsService.hasPermissionFlag({
        authContext,
        permissionFlag: PermissionFlagType.LAYOUTS,
      })) &&
      (await isLayoutsPermissionEnoughForWidgetView(view))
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

  async findModifiableParentViewOrThrow({
    kind,
    entityId,
    authContext,
  }: {
    kind: ViewChildEntityKind;
    entityId: string;
    authContext: WorkspaceAuthContext | undefined;
  }): Promise<ViewDTO | null> {
    if (!isDefined(authContext)) {
      this.throwModifyPermissionDenied();
    }

    const viewId =
      await this.viewEntityLookupService.findViewIdByEntityIdAndKind(
        kind,
        entityId,
        authContext.workspace.id,
      );

    if (!isDefined(viewId)) {
      return null;
    }

    return this.findModifiableViewOrThrow({
      viewId,
      authContext,
      permissionFlag: ItemPermissionFlag.VIEW_UPDATE,
    });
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
      this.throwModifyPermissionDenied();
    }
  }

  private throwCreatePermissionDenied(): never {
    throw new ViewException(
      generateViewExceptionMessage(
        ViewExceptionMessageKey.VIEW_CREATE_PERMISSION_DENIED,
      ),
      ViewExceptionCode.VIEW_CREATE_PERMISSION_DENIED,
      {
        userFriendlyMessage: generateViewUserFriendlyExceptionMessage(
          ViewExceptionMessageKey.VIEW_CREATE_PERMISSION_DENIED,
        ),
      },
    );
  }

  private throwModifyPermissionDenied(): never {
    throw new ViewException(
      generateViewExceptionMessage(
        ViewExceptionMessageKey.VIEW_MODIFY_PERMISSION_DENIED,
      ),
      ViewExceptionCode.VIEW_MODIFY_PERMISSION_DENIED,
      {
        userFriendlyMessage: generateViewUserFriendlyExceptionMessage(
          ViewExceptionMessageKey.VIEW_MODIFY_PERMISSION_DENIED,
        ),
      },
    );
  }
}
