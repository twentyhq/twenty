import { defineWorkflow } from 'twenty-sdk/define';

export default defineWorkflow({
  universalIdentifier: 'a19a427c-243f-57ea-acaf-3fa86c1dd1a2',
  name: 'Draft renewal reminder',
  version: {
    trigger: {
      type: 'MANUAL',
      nextStepIds: [
        '57cc5818-d735-506f-a17c-b58ddb4674ff',
      ],
      settings: {
        availability: {
          type: 'GLOBAL',
        },
        icon: 'IconMail',
      },
      name: 'Launch manually',
    },
    steps: [
      {
        universalIdentifier: '57cc5818-d735-506f-a17c-b58ddb4674ff',
        name: 'Draft the reminder',
        type: 'AI_AGENT',
        nextStepIds: [],
        input: {
          agentUniversalIdentifier: 'b1261ac2-e0be-46a9-b9c2-1f3aeaad17db',
          humanInputInstructions: 'Have every email reviewed before it goes out.',
          prompt: 'Draft a renewal reminder for the account and have it reviewed before it goes out.',
        },
        outputSchema: {},
      },
    ],
  },
});
