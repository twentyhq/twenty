import { isLayoutCustomizationModeEnabledState } from '@/layout-customization/states/isLayoutCustomizationModeEnabledState';
import { permissionFlagMapSelector } from '@/settings/roles/states/permissionFlagMapSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { PermissionFlagType } from '~/generated-metadata/graphql';

export const isRecordLayoutCustomizationEnabledSelector =
  createAtomSelector<boolean>({
    key: 'isRecordLayoutCustomizationEnabledSelector',
    get: ({ get }) =>
      get(isLayoutCustomizationModeEnabledState) &&
      get(permissionFlagMapSelector)[PermissionFlagType.RECORD_LAYOUT_UPDATE],
  });
