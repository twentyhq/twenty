import { type PermissionFlagType } from 'twenty-shared/constants';

export type PermissionDeniedTool = {
  name: string;
  missingPermissionFlags: PermissionFlagType[];
};
