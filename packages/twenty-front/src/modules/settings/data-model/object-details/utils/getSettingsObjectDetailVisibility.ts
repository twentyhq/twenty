import {
  FieldMetadataType,
  StandardObjectNameSingular,
} from 'twenty-shared/types';

import { isHiddenSystemField } from '@/object-metadata/utils/isHiddenSystemField';
import { type SettingsObjectDetailVisibilityObjectMetadataItem } from '@/settings/data-model/object-details/types/SettingsObjectDetailVisibilityObjectMetadataItem';

export const getSettingsObjectDetailVisibility = ({
  objectMetadataItem,
  isReadOnly,
}: {
  objectMetadataItem: SettingsObjectDetailVisibilityObjectMetadataItem;
  isReadOnly: boolean;
}) => ({
  isLayoutTabShown:
    !objectMetadataItem.isRemote &&
    objectMetadataItem.nameSingular !== StandardObjectNameSingular.Dashboard,
  isRelationsSectionShown: objectMetadataItem.fields.some(
    (field) =>
      !isHiddenSystemField(field) &&
      (field.type === FieldMetadataType.RELATION ||
        field.type === FieldMetadataType.MORPH_RELATION),
  ),
  isRelatedRecordsSectionShown: !objectMetadataItem.isRemote,
  isValidationRulesSectionShown:
    !objectMetadataItem.isRemote && !objectMetadataItem.isSystem,
  isDangerZoneSectionShown: !isReadOnly,
});
