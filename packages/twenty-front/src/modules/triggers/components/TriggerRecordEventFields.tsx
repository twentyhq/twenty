import { useLingui } from '@lingui/react/macro';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { type SelectOption } from 'twenty-ui/primitives/input';

import { ObjectFieldsMultiSelect } from '@/object-metadata/components/ObjectFieldsMultiSelect';
import { useFilteredObjectMetadataItems } from '@/object-metadata/hooks/useFilteredObjectMetadataItems';
import { useObjectMetadataItemSelectOptions } from '@/object-metadata/hooks/useObjectMetadataItemSelectOptions';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMultiSelectValue } from '@/object-record/record-field/ui/types/FieldMetadata';
import { Select } from '@/ui/input/components/Select';
import { GenericDropdownContentWidth } from '@/ui/layout/dropdown/constants/GenericDropdownContentWidth';

type TriggerRecordEventFieldsProps = {
  dropdownId: string;
  objectNameSingular: string;
  onObjectNameSingularChange: (objectNameSingular: string) => void;
  everyObjectOption?: SelectOption;
  updatedFields: string[] | null | undefined;
  onUpdatedFieldsChange: (updatedFields: string[] | null) => void;
  hasUpdatedFields: boolean;
  renderCondition: (
    objectMetadataItem: EnrichedObjectMetadataItem,
  ) => ReactNode;
  isReadOnly: boolean;
};

export const TriggerRecordEventFields = ({
  dropdownId,
  objectNameSingular,
  onObjectNameSingularChange,
  everyObjectOption,
  updatedFields,
  onUpdatedFieldsChange,
  hasUpdatedFields,
  renderCondition,
  isReadOnly,
}: TriggerRecordEventFieldsProps) => {
  const { t } = useLingui();
  const { objectMetadataItems } = useFilteredObjectMetadataItems();
  const objectOptions = useObjectMetadataItemSelectOptions({
    selectedObjectNameSingular: objectNameSingular,
  });

  const selectedObjectMetadataItem = objectMetadataItems.find(
    (item) => item.isActive && item.nameSingular === objectNameSingular,
  );

  const handleFieldsChange = (fields: FieldMultiSelectValue | string) =>
    onUpdatedFieldsChange(isDefined(fields) ? [fields].flat() : null);

  return (
    <>
      <Select
        dropdownId={dropdownId}
        label={t`Record Type`}
        fullWidth
        disabled={isReadOnly}
        value={objectNameSingular}
        emptyOption={{ label: t`Select an option`, value: '' }}
        options={[
          ...objectOptions,
          ...(isDefined(everyObjectOption) ? [everyObjectOption] : []),
        ]}
        onChange={onObjectNameSingularChange}
        withSearchInput
        dropdownSideOffset={4}
        dropdownWidth={GenericDropdownContentWidth.ExtraLarge}
      />
      {isDefined(selectedObjectMetadataItem) && hasUpdatedFields && (
        <ObjectFieldsMultiSelect
          key={objectNameSingular}
          label={t`Fields (Optional)`}
          placeholder={t`Select specific fields to listen to`}
          objectMetadataItem={selectedObjectMetadataItem}
          handleFieldsChange={handleFieldsChange}
          readonly={isReadOnly}
          defaultFields={updatedFields}
          actionType="DATABASE_EVENT"
        />
      )}
      {isDefined(selectedObjectMetadataItem) &&
        renderCondition(selectedObjectMetadataItem)}
    </>
  );
};
