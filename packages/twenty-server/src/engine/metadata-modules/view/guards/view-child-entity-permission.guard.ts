import { ItemPermissionFlag } from 'twenty-shared/constants';
import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
  type Type,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

import { type ViewChildEntityKind } from 'src/engine/metadata-modules/view/types/view-permissions.type';
import { buildWorkspaceAuthContextFromRequest } from 'src/engine/core-modules/auth/utils/build-workspace-auth-context-from-request.util';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { ViewEntityLookupService } from 'src/engine/metadata-modules/view/services/view-entity-lookup.service';
import { resolveViewChildEntityId } from 'src/engine/metadata-modules/view/utils/resolve-view-child-entity-id.util';

export const ViewChildEntityPermissionGuard = (
  kind: ViewChildEntityKind,
): Type<CanActivate> => {
  @Injectable()
  class ViewChildEntityPermissionGuardMixin implements CanActivate {
    constructor(
      private readonly viewAccessService: ViewAccessService,
      private readonly viewEntityLookupService: ViewEntityLookupService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
      const gqlContext = GqlExecutionContext.create(context);
      const request = gqlContext.getContext().req;
      const args = gqlContext.getArgs();

      const entityId = resolveViewChildEntityId({
        args,
        params: request.params,
      });

      const viewId = entityId
        ? await this.viewEntityLookupService.findViewIdByEntityIdAndKind(
            kind,
            entityId,
            request.workspace.id,
          )
        : null;

      return this.viewAccessService.canUserModifyView({
        viewId,
        authContext: buildWorkspaceAuthContextFromRequest(request),
        permissionFlag: ItemPermissionFlag.VIEW_UPDATE,
      });
    }
  }

  return ViewChildEntityPermissionGuardMixin;
};
