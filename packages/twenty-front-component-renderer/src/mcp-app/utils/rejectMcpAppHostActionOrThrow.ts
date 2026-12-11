import { CustomError } from 'twenty-shared/utils';

export const rejectMcpAppHostActionOrThrow = async (): Promise<never> => {
  throw new CustomError(
    'This host action is unavailable when the component renders in an MCP App.',
    'FRONT_COMPONENT_MCP_APP_HOST_ACTION_UNAVAILABLE',
  );
};
