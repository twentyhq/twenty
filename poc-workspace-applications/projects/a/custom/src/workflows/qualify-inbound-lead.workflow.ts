import { defineWorkflow } from 'twenty-sdk/define';

export default defineWorkflow({
  universalIdentifier: '53d60d68-e91f-54c6-a00b-08976adef31c',
  name: 'Qualify inbound lead',
  version: {
    trigger: {
      type: 'MANUAL',
      nextStepIds: [
        'c9dc04b4-e8c1-5354-a62a-95c24014bdf1',
      ],
      settings: {
        availability: {
          type: 'GLOBAL',
        },
        icon: 'IconUserCheck',
      },
      name: 'Launch manually',
    },
    steps: [
      {
        universalIdentifier: 'c9dc04b4-e8c1-5354-a62a-95c24014bdf1',
        name: 'Qualify the lead',
        type: 'AI_AGENT',
        nextStepIds: [],
        input: {
          agentUniversalIdentifier: 'b1261ac2-e0be-46a9-b9c2-1f3aeaad17db',
          humanInputInstructions: 'Ask me who should follow up when the lead could go to more than one owner.',
          prompt: 'Qualify the inbound lead and draft the first reply.',
        },
        outputSchema: {},
      },
    ],
  },
});
