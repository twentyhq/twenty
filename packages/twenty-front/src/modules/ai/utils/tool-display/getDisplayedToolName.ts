import { getToolName } from 'ai';

import { unwrapToolInput } from '@/ai/utils/tool-display/unwrapToolInput';

export const getDisplayedToolName = (part: Parameters<typeof getToolName>[0]) =>
  unwrapToolInput({ input: part.input, toolName: getToolName(part) }).toolName;
