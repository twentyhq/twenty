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
});

// Run it on a schedule, on an event or over HTTP:
// twenty app add trigger --name ${kebabCaseName} --logic-function ${universalIdentifier}
`;
};
