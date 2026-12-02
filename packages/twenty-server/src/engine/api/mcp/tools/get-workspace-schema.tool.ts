import { z } from 'zod';

export const GET_WORKSPACE_SCHEMA_TOOL_NAME = 'get_workspace_schema';

export const getWorkspaceSchemaInputSchema = z.object({});

export type GetWorkspaceSchemaResult = {
  schema: string;
};

export const createGetWorkspaceSchemaTool = (
  findWorkspaceSchemaSection: () => Promise<string>,
) => ({
  description:
    'Describe this workspace in one call: every object you can read, with its fields, relations and select option values. Call it before reading or writing records; use get_field_metadata only for objects it lists by name alone.',
  inputSchema: getWorkspaceSchemaInputSchema,
  execute: async (): Promise<GetWorkspaceSchemaResult> => ({
    schema: await findWorkspaceSchemaSection(),
  }),
});
