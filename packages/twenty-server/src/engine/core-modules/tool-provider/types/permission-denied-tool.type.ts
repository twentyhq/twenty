import { type TwentyPermissionFlag } from 'twenty-shared/application';

export type PermissionDeniedTool = {
  name: string;
  missingPermissionFlags: TwentyPermissionFlag[];
};
