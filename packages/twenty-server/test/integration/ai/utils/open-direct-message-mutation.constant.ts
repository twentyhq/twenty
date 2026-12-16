import { parse } from 'graphql';

export const OPEN_DIRECT_MESSAGE = parse(
  'mutation OpenDirectMessage($workspaceMemberId: UUID!) { openDirectMessage(workspaceMemberId: $workspaceMemberId) }',
);
