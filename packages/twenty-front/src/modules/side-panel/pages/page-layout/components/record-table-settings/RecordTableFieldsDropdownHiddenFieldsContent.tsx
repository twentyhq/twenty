import { ChartSettingsDropdownSection } from '@/side-panel/pages/page-layout/components/chart-settings/ChartSettingsDropdownSection';
import { Dropdown } from 'twenty-ui/components/navigation';
import { useActiveFieldMetadataItems } from '@/object-metadata/hooks/useActiveFieldMetadataItems';
import { useObjectMetadataItemById } from '@/object-metadata/hooks/useObjectMetadataItemById';
import { useUpdateRecordField } from '@/object-record/record-field/hooks/useUpdateRecordField';
import { useUpsertRecordField } from '@/object-record/record-field/hooks/useUpsertRecordField';
import { currentRecordFieldsComponentState } from '@/object-record/record-field/states/currentRecordFieldsComponentState';
import { type RecordField } from '@/object-record/record-field/types/RecordField';
import { findCanonicalRecordField } from '@/object-record/record-field/utils/findCanonicalRecordField';
import { SelectOptionIcon } from '@/ui/input/components/SelectOptionIcon';
import { useAtomComponentStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomComponentStateValue';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconEye } from 'twenty-ui/icon';
import { useIcons } from 'twenty-ui/icon/provider';
import { ListItem } from 'twenty-ui/primitives/navigation';
import { v7 } from 'uuid';
import { sortByProperty } from '~/utils/array/sortByProperty';
import { useLingui } from '@lingui/react/macro';

type RecordTableFieldsDropdownHiddenFieldsContentProps = {
  objectMetadataId: string;
  recordIndexId: string;
  onFieldUpdated?: (
    viewFieldId: string,
    update: Partial<{ isVisible: boolean }>,
  ) => void;
  onFieldCreated?: (recordField: RecordField) => void;
};

export const RecordTableFieldsDropdownHiddenFieldsContent = ({
  objectMetadataId,
  recordIndexId,
  onFieldUpdated,
  onFieldCreated,
}: RecordTableFieldsDropdownHiddenFieldsContentProps) => {
  const { t } = useLingui();
  const { objectMetadataItem } = useObjectMetadataItemById({
    objectId: objectMetadataId,
  });

  const { getIcon } = useIcons();

  const { upsertRecordField } = useUpsertRecordField(recordIndexId);

  const { updateRecordField } = useUpdateRecordField(recordIndexId);

  const currentRecordFields = useAtomComponentStateValue(
    currentRecordFieldsComponentState,
  );

  const { activeFieldMetadataItems } = useActiveFieldMetadataItems({
    objectMetadataItem,
  });

  const visibleRecordFields = currentRecordFields.filter(
    (recordField) => recordField.isVisible,
  );

  const hiddenFieldMetadataItems = activeFieldMetadataItems
    .filter(
      (fieldMetadataItem) =>
        !isDefined(
          findCanonicalRecordField({
            recordFields: visibleRecordFields,
            fieldMetadataItemId: fieldMetadataItem.id,
          }),
        ),
    )
    .toSorted(sortByProperty('label'));

  const handleShowField = (fieldMetadataId: string) => {
    const existingRecordField = findCanonicalRecordField({
      recordFields: currentRecordFields,
      fieldMetadataItemId: fieldMetadataId,
    });

    if (isDefined(existingRecordField)) {
      updateRecordField(existingRecordField.id, { isVisible: true });
      onFieldUpdated?.(existingRecordField.id, { isVisible: true });
      return;
    }

    const lastPosition =
      currentRecordFields.toSorted(sortByProperty('position', 'desc'))?.[0]
        ?.position ?? 0;

    const newRecordField: RecordField = {
      id: v7(),
      fieldMetadataItemId: fieldMetadataId,
      size: 100,
      isVisible: true,
      position: lastPosition + 1,
    };

    upsertRecordField(newRecordField);
    onFieldCreated?.(newRecordField);
  };

  return (
    <>
      <Dropdown.Back>{t`Hidden Fields`}</Dropdown.Back>
      <ChartSettingsDropdownSection>
        {hiddenFieldMetadataItems.map((fieldMetadataItem) => (
          <ListItem
            key={fieldMetadataItem.id}
            startIcon={
              <SelectOptionIcon Icon={getIcon(fieldMetadataItem.icon)} />
            }
            actions={
              <LightIconButton
                aria-label={t`Show ${fieldMetadataItem.label}`}
                onClick={() => handleShowField(fieldMetadataItem.id)}
              >
                <IconEye />
              </LightIconButton>
            }
          >
            {fieldMetadataItem.label}
          </ListItem>
        ))}
      </ChartSettingsDropdownSection>
    </>
  );
};
