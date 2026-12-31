import { type ItemPermissionFlagType } from 'twenty-shared/application';

const isReadAction = (itemPermissionFlag: ItemPermissionFlagType) =>
  itemPermissionFlag.endsWith('.read');

export const getItemActionsWithReadDependency = ({
  itemPermissionFlags,
  previousItemPermissionFlags,
  nextItemPermissionFlags,
}: {
  itemPermissionFlags: ItemPermissionFlagType[];
  previousItemPermissionFlags: ItemPermissionFlagType[];
  nextItemPermissionFlags: ItemPermissionFlagType[];
}): ItemPermissionFlagType[] => {
  const isReadTurnedOff =
    previousItemPermissionFlags.some(isReadAction) &&
    !nextItemPermissionFlags.some(isReadAction);

  if (isReadTurnedOff || nextItemPermissionFlags.length === 0) {
    return [];
  }

  return itemPermissionFlags.filter(
    (itemPermissionFlag) =>
      isReadAction(itemPermissionFlag) ||
      nextItemPermissionFlags.includes(itemPermissionFlag),
  );
};
