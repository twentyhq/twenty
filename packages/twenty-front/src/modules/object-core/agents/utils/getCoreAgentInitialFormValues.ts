import { getAgentIcon } from '@/object-core/agents/utils/getAgentIcon';
import { type FindOneAgentQuery } from '~/generated-metadata/graphql';
import { type CoreAgentFormValues } from '@/object-core/agents/validation-schemas/coreAgentFormSchema';

export const getCoreAgentInitialFormValues = (
  agent: FindOneAgentQuery['findOneAgent'],
): CoreAgentFormValues => {
  return {
    name: agent.name,
    label: agent.label,
    description: agent.description,
    icon: getAgentIcon(agent.icon),
    avatarColor: agent.avatarColor,
    avatarShape: agent.avatarShape,
    avatarFace: agent.avatarFace,
    modelId: agent.modelId,
    prompt: agent.prompt,
    modelConfiguration: agent.modelConfiguration || {},
    humanReview: agent.humanReview ?? null,
  };
};
