import { type AgentDTO } from 'src/engine/metadata-modules/ai/ai-agent/dtos/agent.dto';

export const toAgentSummary = (
  agent: Pick<
    AgentDTO,
    | 'id'
    | 'name'
    | 'label'
    | 'description'
    | 'icon'
    | 'prompt'
    | 'modelId'
    | 'roleId'
    | 'humanReview'
    | 'applicationId'
  >,
) => ({
  id: agent.id,
  name: agent.name,
  label: agent.label,
  description: agent.description,
  icon: agent.icon,
  prompt: agent.prompt,
  modelId: agent.modelId,
  roleId: agent.roleId,
  humanReview: agent.humanReview,
  applicationId: agent.applicationId,
});
