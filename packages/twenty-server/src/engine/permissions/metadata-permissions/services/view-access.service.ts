import { Injectable } from '@nestjs/common';

import { workspaceAuthContextStorage } from 'src/engine/core-modules/auth/storage/workspace-auth-context.storage';
import { PermissionFlagType } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';

import { SettingPermissionsService } from 'src/engine/permissions/setting-permissions.service';
import { ViewEntityLookupService } from 'src/engine/metadata-modules/view/services/view-entity-lookup.service';
import {
  type ViewAccessContext,
  type ViewChildEntityKind,
} from 'src/engine/metadata-modules/view/types/view-permissions.type';
import { type ViewDTO } from 'src/engine/metadata-modules/view/dtos/view.dto';
import {
  ViewException,
  ViewExceptionCode,
  ViewExceptionMessageKey,
  generateViewExceptionMessage,
  generateViewUserFriendlyExceptionMessage,
} from 'src/engine/metadata-modules/view/exceptions/view.exception';
import { ViewService } from 'src/engine/metadata-modules/view/services/view.service';
import { isPrivatableEntityVisibleToCaller } from 'src/engine/permissions/metadata-permissions/utils/is-privatable-entity-visible-to-caller.util';

@Injectable()
export class ViewAccessService {
  constructor(
    private readonly viewService: ViewService,
    private readonly viewEntityLookupService: ViewEntityLookupService,
    private readonly settingPermissionsService: SettingPermissionsService,
  ) {}

  async canUserModifyView({
    viewId,
    accessContext,
    nextIsPrivate,
  }: {
    viewId: string | null;
    accessContext: ViewAccessContext;
    nextIsPrivate?: boolean;
  }): Promise<boolean> {
    // A missing view or child entity is let through so the service throws
    // its entity-specific NOT_FOUND error instead of a generic one
    if (!viewId) {
      return true;
    }

    const view = await this.viewService.findById(
      viewId,
      accessContext.workspaceId,
    );

    if (
      !isDefined(view) ||
      !isPrivatableEntityVisibleToCaller({
        privatableEntity: view,
        authContext: accessContext.authContext,
      })
    ) {
      return true;
    }

    await this.assertCanModifyViewOrThrow({
      view,
      accessContext,
      nextIsPrivate,
    });

    return true;
  }

  async canUserCreateView({
    isPrivate,
    accessContext,
  }: {
    isPrivate: boolean;
    accessContext: ViewAccessContext;
  }): Promise<boolean> {
    // Only a user can own a private view; API keys and applications cannot
    if (isPrivate) {
      if (!isDefined(accessContext.userWorkspaceId)) {
        this.throwCreatePermissionDenied();
      }

      return true;
    }

    const hasPermission = await this.hasViewsPermission(accessContext);

    if (!hasPermission) {
      this.throwCreatePermissionDenied();
    }

    return true;
  }

  async findModifiableViewOrThrow({
    viewId,
    accessContext,
    nextIsPrivate,
  }: {
    viewId: string;
    accessContext: ViewAccessContext;
    nextIsPrivate?: boolean;
  }): Promise<ViewDTO> {
    const view = await this.viewService.findById(
      viewId,
      accessContext.workspaceId,
    );

    if (
      !isDefined(view) ||
      !isPrivatableEntityVisibleToCaller({
        privatableEntity: view,
        authContext: accessContext.authContext,
      })
    ) {
      throw new ViewException(
        `View with id ${viewId} not found`,
        ViewExceptionCode.VIEW_NOT_FOUND,
      );
    }

    await this.assertCanModifyViewOrThrow({
      view,
      accessContext,
      nextIsPrivate,
    });

    return view;
  }

  async findModifiableParentViewOrThrow({
    kind,
    entityId,
    accessContext,
  }: {
    kind: ViewChildEntityKind;
    entityId: string;
    accessContext: ViewAccessContext;
  }): Promise<ViewDTO | null> {
    const viewId =
      await this.viewEntityLookupService.findViewIdByEntityIdAndKind(
        kind,
        entityId,
        accessContext.workspaceId,
      );

    if (!isDefined(viewId)) {
      return null;
    }

    return this.findModifiableViewOrThrow({ viewId, accessContext });
  }

  private async assertCanModifyViewOrThrow({
    view,
    accessContext,
    nextIsPrivate,
  }: {
    view: Pick<ViewDTO, 'isPrivate' | 'createdByUserWorkspaceId'>;
    accessContext: ViewAccessContext;
    nextIsPrivate?: boolean;
  }): Promise<void> {
    const isOwnUnlistedView =
      view.isPrivate &&
      isDefined(accessContext.userWorkspaceId) &&
      view.createdByUserWorkspaceId === accessContext.userWorkspaceId;

    // Publishing an unlisted view creates a workspace view, so it needs VIEWS
    const isStayingUnlisted = !isDefined(nextIsPrivate) || nextIsPrivate;

    if (isOwnUnlistedView && isStayingUnlisted) {
      return;
    }

    if (!(await this.hasViewsPermission(accessContext))) {
      this.throwModifyPermissionDenied();
    }
  }

  private async hasViewsPermission({
    authContext,
  }: ViewAccessContext): Promise<boolean> {
    return this.settingPermissionsService.hasPermissionFlag({
      authContext: authContext ?? workspaceAuthContextStorage.getStore(),
      permissionFlag: PermissionFlagType.VIEWS,
    });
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
