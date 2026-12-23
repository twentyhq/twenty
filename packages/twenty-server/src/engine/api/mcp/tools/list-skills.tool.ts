import { z } from 'zod';

import { type ToolContext } from 'src/engine/core-modules/tool-provider/types/tool-context.type';
import { type SkillService } from 'src/engine/metadata-modules/skill/skill.service';
import { type ApplicationAccessService } from 'src/engine/permissions/application-access/application-access.service';
import { isApplicationReachable } from 'src/engine/permissions/application-access/utils/is-application-reachable.util';
import { resolveToolCallerReachableApplications } from 'src/engine/core-modules/tool-provider/utils/resolve-tool-caller-reachable-applications.util';

export const LIST_SKILLS_TOOL_NAME = 'list_skills';

const listSkillsInputSchema = z.object({
  includeInactive: z
    .boolean()
    .optional()
    .describe(
      'Also list deactivated skills, which agents cannot load, e.g. to reactivate one with update_skill. Needs the AI permission; ignored without it.',
    ),
});

type ListSkillsResult = {
  skills: {
    id: string;
    name: string;
    label: string;
    description: string | null;
    isActive: boolean;
  }[];
  message: string;
};

export const createListSkillsTool = ({
  skillService,
  applicationAccessService,
  context,
  canReadInactiveSkills,
}: {
  skillService: SkillService;
  applicationAccessService: ApplicationAccessService;
  context: Pick<ToolContext, 'workspaceId' | 'application' | 'authContext'>;
  canReadInactiveSkills: () => Promise<boolean>;
}) => ({
  description:
    'List the active skills in the workspace with what each is for. Use it to pick skills for load_skills, or to get the id of one to edit.',
  inputSchema: listSkillsInputSchema,
  execute: async ({
    includeInactive = false,
  }: z.infer<typeof listSkillsInputSchema> = {}): Promise<ListSkillsResult> => {
    const workspaceSkills =
      includeInactive && (await canReadInactiveSkills())
        ? await skillService.findAll(context.workspaceId)
        : await skillService.findAllFlatSkills(context.workspaceId);

    const reachableApplications = await resolveToolCallerReachableApplications({
      applicationAccessService,
      context,
      operation: 'read',
    });
    const skills = workspaceSkills.filter(({ applicationId }) =>
      isApplicationReachable({ reachableApplications, applicationId }),
    );

    return {
      skills: skills.map(({ id, name, label, description, isActive }) => ({
        id,
        name,
        label,
        description: description ?? null,
        isActive,
      })),
      message:
        skills.length > 0
          ? `Found ${skills.length} skill(s).`
          : 'No skills are currently available in this workspace.',
    };
  },
});
