import { type ToolCategory } from 'twenty-shared/ai';
import { type PermissionFlagType } from 'twenty-shared/constants';

export type PermissionDeniedTool = {
  name: string;
  category: ToolCategory;
  missingPermissionFlags: PermissionFlagType[];
};
