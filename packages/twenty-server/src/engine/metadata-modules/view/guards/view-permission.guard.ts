import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  type Type,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

import { isBoolean, isNonEmptyString } from '@sniptt/guards';
import { type ItemPermissionFlagType } from 'twenty-shared/application';

import { buildWorkspaceAuthContextFromRequest } from 'src/engine/core-modules/auth/utils/build-workspace-auth-context-from-request.util';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';

export const ViewPermissionGuard = (
  permissionFlag: ItemPermissionFlagType,
): Type<CanActivate> => {
  @Injectable()
  class ViewPermissionGuardMixin implements CanActivate {
    constructor(private readonly viewAccessService: ViewAccessService) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
      const gqlContext = GqlExecutionContext.create(context);
      const request = gqlContext.getContext().req;
      const args = gqlContext.getArgs();

      const viewId =
        [args?.id, request.params?.id].find(isNonEmptyString) ?? null;

      const input = args?.input ?? request.body;

      const nextIsPrivate = isBoolean(input?.isPrivate)
        ? input.isPrivate
        : undefined;

      return this.viewAccessService.canUserModifyView({
        viewId,
        authContext: buildWorkspaceAuthContextFromRequest(request),
        permissionFlag,
        nextIsPrivate,
      });
    }
  }

  return ViewPermissionGuardMixin;
};
