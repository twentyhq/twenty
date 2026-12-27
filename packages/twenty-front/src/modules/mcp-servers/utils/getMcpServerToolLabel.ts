import { type FindManyMcpServersQuery } from '~/generated-metadata/graphql';

export const getMcpServerToolLabel = (
  tool: Pick<
    FindManyMcpServersQuery['mcpServers'][number]['tools'][number],
    'name' | 'annotations'
  >,
): string => tool.annotations?.title ?? tool.name;
