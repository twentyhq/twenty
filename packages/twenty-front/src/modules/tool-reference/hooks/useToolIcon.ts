import { useGetToolIndex } from '@/ai/hooks/useGetToolIndex';
import { isDefined } from 'twenty-shared/utils';

// Tool references only carry a name and a label, so the icon comes from the cached tool index
export const useToolIcon = (toolName: string | null): string | null => {
  const { toolIndex } = useGetToolIndex({ skip: !isDefined(toolName) });

  return toolIndex.find(({ name }) => name === toolName)?.icon ?? null;
};
