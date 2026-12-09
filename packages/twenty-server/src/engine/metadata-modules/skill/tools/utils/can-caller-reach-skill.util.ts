import { canCallerReachApplication } from 'src/engine/core-modules/application/utils/can-caller-reach-application.util';
import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type SkillDTO } from 'src/engine/metadata-modules/skill/dtos/skill.dto';

// Mirrors the skill resolver's ApplicationTargetGuard: an application token only reaches its own skills
export const canCallerReachSkill = ({
  skill,
  context,
  operation,
}: {
  skill: Pick<SkillDTO, 'applicationId'>;
  context: Pick<ToolContext, 'application' | 'authContext'>;
  operation: 'read' | 'manage';
}): boolean =>
  operation === 'manage'
    ? canCallerReachApplication({
        callingApplication: context.application,
        applicationId: skill.applicationId,
        operation,
      })
    : canCallerReachApplication({
        callingApplication: context.application,
        applicationId: skill.applicationId,
        operation,
        workspaceCustomApplicationId:
          context.authContext?.workspace.workspaceCustomApplicationId,
      });
