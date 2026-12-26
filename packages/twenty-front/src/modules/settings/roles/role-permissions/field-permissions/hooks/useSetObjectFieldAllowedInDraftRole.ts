import { FieldMetadataType } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { fieldMetadataItemsSelector } from '@/metadata-store/states/fieldMetadataItemsSelector';
import { flatObjectMetadataItemsSelector } from '@/object-metadata/states/flatObjectMetadataItemsSelector';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type SettingsRoleFieldsSelectMode } from '@/settings/roles/role-permissions/field-permissions/types/SettingsRoleFieldsSelectMode';
import { getRoleWithObjectFieldAllowedChange } from '@/settings/roles/role-permissions/field-permissions/utils/getRoleWithObjectFieldAllowedChange';
import { settingsDraftRoleFamilyState } from '@/settings/roles/states/settingsDraftRoleFamilyState';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSetAtomFamilyState } from '@/ui/utilities/state/jotai/hooks/useSetAtomFamilyState';

export const useSetObjectFieldAllowedInDraftRole = (roleId: string) => {
  const setSettingsDraftRole = useSetAtomFamilyState(
    settingsDraftRoleFamilyState,
    roleId,
  );
  // The unfiltered metadata store: the inverse field may be one the current user cannot read
  const fieldMetadataItems = useAtomStateValue(fieldMetadataItemsSelector);
  const flatObjectMetadataItems = useAtomStateValue(
    flatObjectMetadataItemsSelector,
  );

  const findInverseObjectField = ({
    type,
    relation,
  }: Pick<FieldMetadataItem, 'type' | 'relation'>) => {
    if (type !== FieldMetadataType.RELATION || !isDefined(relation)) {
      return undefined;
    }

    const inverseField = fieldMetadataItems.find(
      ({ id }) => id === relation.targetFieldMetadata.id,
    );
    const inverseObject = flatObjectMetadataItems.find(
      ({ id }) => id === relation.targetObjectMetadata.id,
    );

    return isDefined(inverseField) && isDefined(inverseObject)
      ? {
          objectUniversalIdentifier: inverseObject.universalIdentifier,
          fieldUniversalIdentifier: inverseField.universalIdentifier,
        }
      : undefined;
  };

  const setObjectFieldAllowedInDraftRole = ({
    objectUniversalIdentifier,
    fieldMetadataItem,
    mode,
    isAllowed,
  }: {
    objectUniversalIdentifier: string;
    fieldMetadataItem: Pick<
      FieldMetadataItem,
      'universalIdentifier' | 'type' | 'relation'
    >;
    mode: SettingsRoleFieldsSelectMode;
    isAllowed: boolean;
  }) =>
    setSettingsDraftRole((currentSettingsDraftRole) =>
      getRoleWithObjectFieldAllowedChange({
        role: currentSettingsDraftRole,
        objectField: {
          objectUniversalIdentifier,
          fieldUniversalIdentifier: fieldMetadataItem.universalIdentifier,
        },
        inverseObjectField: findInverseObjectField(fieldMetadataItem),
        mode,
        isAllowed,
      }),
    );

  return { setObjectFieldAllowedInDraftRole };
};
