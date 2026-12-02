import { SEARCH_RECORDS_TOOL_NAME } from 'twenty-shared/ai';
import {
  IconBook2,
  IconDatabase,
  IconMail,
  IconSearch,
  IconTool,
  IconWorld,
} from 'twenty-ui/icon';

const TOOL_ICON_MAPPINGS = [
  {
    keywords: [SEARCH_RECORDS_TOOL_NAME],
    icon: IconSearch,
  },
  {
    keywords: ['learn_tools'],
    icon: IconBook2,
  },
  {
    keywords: ['email'],
    icon: IconMail,
  },
  {
    keywords: ['http_request'],
    icon: IconWorld,
  },
  {
    keywords: ['create_', 'update_', 'find_', 'delete_'],
    icon: IconDatabase,
  },
  {
    keywords: ['workflow', 'handoff'],
    icon: IconTool,
  },
] as const;

export const getToolIcon = (toolName: string) => {
  const mapping = TOOL_ICON_MAPPINGS.find(({ keywords }) =>
    keywords.some((keyword) => toolName.includes(keyword)),
  );

  return mapping?.icon ?? IconTool;
};
