import { AI_CHAT_EXCLUDED_TOOL_NAMES, ToolCategory } from 'twenty-shared/ai';
import { normalizeSearchText } from 'twenty-ui/utilities';

import { type ToolReferenceItem } from '@/tool-reference/types/ToolReferenceItem';
import { type GetToolIndexQuery } from '~/generated-metadata/graphql';

// MCP tools often have no title, so their label is a raw snake_case name
const normalizeToolSearchText = (text: string) =>
  normalizeSearchText(text).replace(/[_-]+/g, ' ');

export const getToolReferenceItems = ({
  toolIndex,
  query,
}: {
  toolIndex: Pick<
    GetToolIndexQuery['getToolIndex'][number],
    'name' | 'label' | 'description' | 'category' | 'icon'
  >[];
  query: string;
}): ToolReferenceItem[] => {
  const normalizedQuery = normalizeToolSearchText(query.trim());

  return toolIndex
    .filter(
      (tool) =>
        // the assistant works with generic record tools, not the per-object ones listed here
        tool.category !== ToolCategory.DATABASE_CRUD &&
        !AI_CHAT_EXCLUDED_TOOL_NAMES.has(tool.name) &&
        (normalizeToolSearchText(tool.name).includes(normalizedQuery) ||
          normalizeToolSearchText(tool.label).includes(normalizedQuery)),
    )
    .sort((toolA, toolB) => toolA.label.localeCompare(toolB.label))
    .map(({ name, label, description, icon }) => ({
      name,
      label,
      description,
      icon,
    }));
};
