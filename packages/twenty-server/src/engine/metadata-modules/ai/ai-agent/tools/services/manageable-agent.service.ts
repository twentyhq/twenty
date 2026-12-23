import { Injectable } from '@nestjs/common';

import { ApplicationService } from 'src/engine/core-modules/application/application.service';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { AgentService } from 'src/engine/metadata-modules/ai/ai-agent/agent.service';
import {
  AiException,
  AiExceptionCode,
} from 'src/engine/metadata-modules/ai/ai.exception';
import { type FlatAgentWithRoleId } from 'src/engine/metadata-modules/flat-agent/types/flat-agent.type';
import { ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { resolveToolCallerReachableApplications } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-caller-reachable-applications.util';

@Injectable()
export class ManageableAgentService {
  constructor(
    private readonly agentService: AgentService,
    private readonly applicationService: ApplicationService,
    private readonly applicationAccessService: ApplicationAccessService,
  ) {}

  async findManageableAgentOrThrow({
    agentId,
    context,
  }: {
    agentId: string;
    context: ToolContext;
  }): Promise<FlatAgentWithRoleId> {
    const agent = await this.agentService.findOneAgentById({
      id: agentId,
      workspaceId: context.workspaceId,
    });

    if (
      !isApplicationReachable({
        reachableApplications: await resolveToolCallerReachableApplications({
          applicationAccessService: this.applicationAccessService,
          context,
          operation: 'manage',
        }),
        applicationId: agent.applicationId,
      })
    ) {
      throw new AiException('Agent not found', AiExceptionCode.AGENT_NOT_FOUND);
    }

    const { workspaceCustomFlatApplication } =
      await this.applicationService.findWorkspaceTwentyStandardAndCustomApplicationOrThrow(
        { workspaceId: context.workspaceId },
      );

    if (agent.applicationId !== workspaceCustomFlatApplication.id) {
      throw new AiException(
        'This agent is defined by an installed application: change it in that application',
        AiExceptionCode.INVALID_AGENT_INPUT,
      );
    }

    return agent;
  }
}
