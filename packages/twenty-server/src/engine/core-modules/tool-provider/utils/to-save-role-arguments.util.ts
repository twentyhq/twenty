import { type ToolArguments } from 'src/engine/core-modules/tool-provider/types/tool-name-alias.type';

const SAVE_ROLE_KEY_BY_OLD_KEY = new Map([
  ['canReadAllObjectRecords', 'canReadAllRecords'],
  ['canUpdateAllObjectRecords', 'canUpdateAllRecords'],
  ['canSoftDeleteAllObjectRecords', 'canSoftDeleteAllRecords'],
  ['canDestroyAllObjectRecords', 'canDestroyAllRecords'],
]);

export const toSaveRoleArguments = (
  toolArguments: ToolArguments,
): ToolArguments =>
  Object.fromEntries(
    Object.entries(toolArguments).map(([key, value]) => [
      SAVE_ROLE_KEY_BY_OLD_KEY.get(key) ?? key,
      value,
    ]),
  );
