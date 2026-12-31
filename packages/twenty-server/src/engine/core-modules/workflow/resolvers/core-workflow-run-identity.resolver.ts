import { UseGuards } from '@nestjs/common';
import { Parent, ResolveField } from '@nestjs/graphql';

import { CoreResolver } from 'src/engine/api/graphql/graphql-config/decorators/core-resolver.decorator';
import { RunIdentityDescriptionDTO } from 'src/engine/core-modules/run-identity/dtos/run-identity-description.dto';
import { CoreWorkflowDTO } from 'src/engine/core-modules/workflow/dtos/core-workflow.dto';
import { CoreWorkflowRunIdentityService } from 'src/engine/core-modules/workflow/services/core-workflow-run-identity.service';
import { WorkspaceEntity } from 'src/engine/core-modules/workspace/workspace.entity';
import { AuthWorkspace } from 'src/engine/decorators/auth/auth-workspace.decorator';
import { NoPermissionGuard } from 'src/engine/guards/no-permission.guard';

@CoreResolver(() => CoreWorkflowDTO)
export class CoreWorkflowRunIdentityResolver {
  constructor(
    private readonly coreWorkflowRunIdentityService: CoreWorkflowRunIdentityService,
  ) {}

  @ResolveField(() => RunIdentityDescriptionDTO, {
    nullable: true,
    description: 'Who its automatic runs act as; null when nobody is set',
  })
  @UseGuards(NoPermissionGuard)
  async runsAs(
    @AuthWorkspace() { id: workspaceId }: WorkspaceEntity,
    @Parent() { id: coreWorkflowId }: CoreWorkflowDTO,
  ): Promise<RunIdentityDescriptionDTO | null> {
    return this.coreWorkflowRunIdentityService.findOneByCoreWorkflowId({
      workspaceId,
      coreWorkflowId,
    });
  }
}
