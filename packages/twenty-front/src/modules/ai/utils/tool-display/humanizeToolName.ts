import { capitalize } from 'twenty-shared/utils';

export const humanizeToolName = (toolName: string) =>
  capitalize(toolName.replace(/[_.-]+/g, ' ').trim());
