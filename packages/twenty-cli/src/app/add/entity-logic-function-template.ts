import { randomUUID } from 'node:crypto';

import { kebabCase } from '@/app/pull/kebab-case';

export const getLogicFunctionBaseFile = ({
  name,
  universalIdentifier = randomUUID(),
}: {
  name: string;
  universalIdentifier?: string;
}) => {
  const kebabCaseName = kebabCase(name);
  const routeTriggerUniversalIdentifier = randomUUID();
  const cronTriggerUniversalIdentifier = randomUUID();
  const eventTriggerUniversalIdentifier = randomUUID();

  return `import { defineLogicFunction } from 'twenty-sdk/define';

// Logic function handler - rename and implement your logic
const handler = async (params: {
  a: string;
  b: number;
}): Promise<{ message: string }> => {
  const { a, b } = params;

  // Replace with your own logic
  const message = \`Hello, input: \${a} and \${b}\`;

  return { message };
};

export default defineLogicFunction({
  universalIdentifier: '${universalIdentifier}',
  name: '${kebabCaseName}',
  description: 'Add a description for your logic function',
  timeoutSeconds: 5,
  handler,
  // Keep the triggers you need: https://docs.twenty.com/developers/extend/apps/logic/triggers
  // triggers: [
  //   {
  //     universalIdentifier: '${routeTriggerUniversalIdentifier}',
  //     type: 'ROUTE',
  //     settings: {
  //       path: '/${kebabCaseName}',
  //       httpMethods: ['POST'],
  //       isAuthRequired: true,
  //     },
  //   },
  //   {
  //     universalIdentifier: '${cronTriggerUniversalIdentifier}',
  //     type: 'CRON',
  //     settings: { pattern: '0 0 * * *' }, // Daily at midnight
  //   },
  //   {
  //     universalIdentifier: '${eventTriggerUniversalIdentifier}',
  //     type: 'EVENT',
  //     settings: {
  //       on: 'recordEvent',
  //       objectUniversalIdentifier: '<object universal identifier>',
  //       action: 'created',
  //       // Optional: one call per batch of events, the payload then becomes { ...eventInfo, events: [...] }
  //       batchMode: true,
  //     },
  //   },
  // ],
});
`;
};
