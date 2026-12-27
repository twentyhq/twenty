import { ItemPermissionFlag } from 'twenty-shared/constants';
import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';

import { buildWorkspaceAuthContextFromRequest } from 'src/engine/core-modules/auth/utils/build-workspace-auth-context-from-request.util';
import { ViewAccessService } from 'src/engine/permissions/metadata-permissions/services/view-access.service';
import { resolveViewChildEntityViewIds } from 'src/engine/metadata-modules/view/utils/resolve-view-child-entity-view-ids.util';

@Injectable()
export class CreateViewChildEntityPermissionGuard implements CanActivate {
  constructor(private readonly viewAccessService: ViewAccessService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const gqlContext = GqlExecutionContext.create(context);
    const request = gqlContext.getContext().req;
    const args = gqlContext.getArgs();

    const viewIds = resolveViewChildEntityViewIds({
      args,
      body: request.body,
    });
    const authContext = buildWorkspaceAuthContextFromRequest(request);

    if (viewIds.length === 0) {
      return this.viewAccessService.canUserModifyView({
        viewId: null,
        authContext,
        permissionFlag: ItemPermissionFlag.VIEW_UPDATE,
      });
    }

    for (const viewId of viewIds) {
      const canModify = await this.viewAccessService.canUserModifyView({
        viewId,
        authContext,
        permissionFlag: ItemPermissionFlag.VIEW_UPDATE,
      });

      if (!canModify) {
        return false;
      }
    }

    return true;
  }
}
