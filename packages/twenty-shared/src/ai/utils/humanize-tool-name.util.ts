import { capitalize } from '@/utils/strings/capitalize';

export const humanizeToolName = (toolName: string) =>
  capitalize(toolName.replace(/[_.-]+/g, ' ').trim());
