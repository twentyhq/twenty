import { MCP_SERVER_NAME_MAX_LENGTH } from 'twenty-shared/constants';

export const MCP_SERVER_NAME_DESCRIPTION = `Unique identifier its tools are named after: lowercase letters, digits and underscores, starting with a letter, up to ${MCP_SERVER_NAME_MAX_LENGTH} characters (e.g. "linear").`;

export const MCP_SERVER_URL_DESCRIPTION =
  'Streamable HTTP endpoint of the server, e.g. https://mcp.linear.app/mcp';

export const MCP_SERVER_SIGN_IN_SCOPE_DESCRIPTION =
  'For servers that need a sign-in: WORKSPACE shares one connection, USER makes each member sign in with their own account. The sign-in itself happens in Settings.';
