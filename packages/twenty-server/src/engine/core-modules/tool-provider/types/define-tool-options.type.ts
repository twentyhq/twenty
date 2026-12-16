import { type ToolCategory } from 'twenty-shared/ai';

import { type ToolIndexEntry } from 'src/engine/core-modules/tool-provider/types/tool-index-entry.type';
import { type AccessPolicy } from 'src/engine/guards/types/access-policy.type';

export type DefineToolOptions = {
  name: string;
  category: ToolCategory;
  description: string;
  accessPolicy: AccessPolicy;
  icon?: string;
  isDestructive?: boolean;
  isReadOnly?: boolean;
  approval?: ToolIndexEntry['approval'];
  // Reaches systems outside the workspace: sends email, calls a third-party API
  isOpenWorld?: boolean;
};
