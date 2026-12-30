import { type ItemPermissionFlagType } from 'twenty-shared/application';

export type ViewPermissionFlag = Extract<
  ItemPermissionFlagType,
  `view.${string}`
>;
