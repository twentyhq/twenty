import { defineAgent } from 'twenty-sdk/define';

export default defineAgent({
  universalIdentifier: 'b1261ac2-e0be-46a9-b9c2-1f3aeaad17db',
  name: 'workflowAssistant',
  label: 'Workflow Assistant',
  icon: 'IconLego',
  description: 'Runs the seeded workflows that wait for a person.',
  prompt: 'You are a helpful AI assistant. Complete the task based on the workflow context.',
  responseFormat: {
    type: 'text',
  },
});
