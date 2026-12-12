import { type FrontComponentMcpAppSession } from 'twenty-shared/application';
import { z } from 'zod';

const getFrontComponentSessionInputSchema = z.object({
  frontComponentId: z.uuid(),
});

export const createGetFrontComponentSessionTool = (
  openSession: (
    frontComponentId: string,
  ) => Promise<FrontComponentMcpAppSession>,
) => ({
  description:
    'Open a session for a Twenty front component displayed by a tool result: the credentials it uses to call Twenty as the current user.',
  inputSchema: getFrontComponentSessionInputSchema,
  execute: ({
    frontComponentId,
  }: z.infer<typeof getFrontComponentSessionInputSchema>) =>
    openSession(frontComponentId),
});
