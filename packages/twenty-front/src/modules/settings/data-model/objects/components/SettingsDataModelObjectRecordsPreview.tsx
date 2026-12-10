import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { useIcons } from 'twenty-ui/icon/provider';
import { Checkbox } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { useLabelIdentifierFieldMetadataItem } from '@/object-metadata/hooks/useLabelIdentifierFieldMetadataItem';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { FieldDisplay } from '@/object-record/record-field/ui/components/FieldDisplay';
import { FieldContext } from '@/object-record/record-field/ui/contexts/FieldContext';
import { RecordFieldComponentInstanceContext } from '@/object-record/record-field/ui/states/contexts/RecordFieldComponentInstanceContext';
import { SettingsItemTypeTag } from '@/settings/components/SettingsItemTypeTag';
import { StyledSettingsPreviewTableBody } from '@/settings/components/preview-table/StyledSettingsPreviewTableBody';
import { StyledSettingsPreviewTableCell } from '@/settings/components/preview-table/StyledSettingsPreviewTableCell';
import { StyledSettingsPreviewTablePageBar } from '@/settings/components/preview-table/StyledSettingsPreviewTablePageBar';
import { StyledSettingsPreviewTablePageTitle } from '@/settings/components/preview-table/StyledSettingsPreviewTablePageTitle';
import { StyledSettingsPreviewTableRow } from '@/settings/components/preview-table/StyledSettingsPreviewTableRow';
import { StyledSettingsPreviewTableWindow } from '@/settings/components/preview-table/StyledSettingsPreviewTableWindow';
import { SettingsDataModelLabelIdentifierPreviewContextWrapper } from '@/settings/data-model/fields/preview/components/SettingsDataModelLabelIdentifierPreviewContextWrapper';
import { SettingsDataModelObjectRecordsPreviewEffect } from '@/settings/data-model/objects/components/SettingsDataModelObjectRecordsPreviewEffect';
import { useAtomFamilySelectorValue } from '@/ui/utilities/state/jotai/hooks/useAtomFamilySelectorValue';
import { indexViewIdFromObjectMetadataItemFamilySelector } from '@/views/states/selectors/indexViewIdFromObjectMetadataItemFamilySelector';
import { viewFromViewIdFamilySelector } from '@/views/states/selectors/viewFromViewIdFamilySelector';

const PREVIEW_RECORD_COUNT = 8;
const PREVIEW_COLUMN_COUNT = 3;

const StyledValueCell = styled(StyledSettingsPreviewTableCell)`
  color: ${themeCssVariables.font.color.primary};
  overflow: hidden;
`;

type SettingsDataModelObjectRecordsPreviewProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  fallback: ReactNode;
};

export const SettingsDataModelObjectRecordsPreview = ({
  objectMetadataItem,
  fallback,
}: SettingsDataModelObjectRecordsPreviewProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();

  const { labelIdentifierFieldMetadataItem } =
    useLabelIdentifierFieldMetadataItem({
      objectNameSingular: objectMetadataItem.nameSingular,
    });

  const indexViewId = useAtomFamilySelectorValue(
    indexViewIdFromObjectMetadataItemFamilySelector,
    { objectMetadataItemId: objectMetadataItem.id },
  );

  const indexView = useAtomFamilySelectorValue(viewFromViewIdFamilySelector, {
    viewId: indexViewId ?? '',
  });

  const { records } = useFindManyRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    limit: PREVIEW_RECORD_COUNT,
  });

  if (records.length === 0 || !isDefined(labelIdentifierFieldMetadataItem)) {
    return fallback;
  }

  const otherColumns = [...(indexView?.viewFields ?? [])]
    .filter((viewField) => viewField.isVisible)
    .sort((first, second) => first.position - second.position)
    .map((viewField) =>
      objectMetadataItem.fields.find(
        (field) => field.id === viewField.fieldMetadataId && field.isActive,
      ),
    )
    .filter(
      (field): field is FieldMetadataItem =>
        isDefined(field) && field.id !== labelIdentifierFieldMetadataItem.id,
    )
    .slice(0, PREVIEW_COLUMN_COUNT - 1);

  const columns = [labelIdentifierFieldMetadataItem, ...otherColumns];

  return (
    <SettingsDataModelLabelIdentifierPreviewContextWrapper
      objectNameSingular={objectMetadataItem.nameSingular}
      labelIdentifierFieldMetadataItem={labelIdentifierFieldMetadataItem}
    >
      <RecordFieldComponentInstanceContext.Provider
        value={{ instanceId: 'settings-object-records-preview' }}
      >
        <SettingsDataModelObjectRecordsPreviewEffect records={records} />
        <StyledSettingsPreviewTableWindow aria-hidden inert>
          <StyledSettingsPreviewTablePageBar>
            <StyledSettingsPreviewTablePageTitle>
              <ObjectMetadataIcon
                objectMetadataItem={objectMetadataItem}
                size={theme.icon.size.md}
                stroke={theme.icon.stroke.md}
              />
              {objectMetadataItem.labelPlural}
            </StyledSettingsPreviewTablePageTitle>
            <SettingsItemTypeTag item={objectMetadataItem} />
          </StyledSettingsPreviewTablePageBar>
          <StyledSettingsPreviewTableRow
            isSelected={false}
            columnCount={columns.length}
          >
            <StyledSettingsPreviewTableCell>
              <Checkbox size="sm" readOnly tabIndex={-1} />
            </StyledSettingsPreviewTableCell>
            {columns.map((field) => {
              const FieldIcon = getIcon(field.icon);

              return (
                <StyledSettingsPreviewTableCell key={field.id}>
                  <FieldIcon size={theme.icon.size.sm} />
                  {field.label}
                </StyledSettingsPreviewTableCell>
              );
            })}
          </StyledSettingsPreviewTableRow>
          <StyledSettingsPreviewTableBody>
            {records.map((record) => (
              <StyledSettingsPreviewTableRow
                key={record.id}
                isSelected={false}
                columnCount={columns.length}
              >
                <StyledSettingsPreviewTableCell>
                  <Checkbox size="sm" readOnly tabIndex={-1} />
                </StyledSettingsPreviewTableCell>
                {columns.map((field) => (
                  <StyledValueCell key={field.id}>
                    <FieldContext.Provider
                      value={{
                        recordId: record.id,
                        isLabelIdentifier:
                          field.id === labelIdentifierFieldMetadataItem.id,
                        fieldDefinition:
                          formatFieldMetadataItemAsFieldDefinition({
                            field,
                            objectMetadataItem,
                          }),
                        isRecordFieldReadOnly: true,
                        disableChipClick: true,
                      }}
                    >
                      <FieldDisplay />
                    </FieldContext.Provider>
                  </StyledValueCell>
                ))}
              </StyledSettingsPreviewTableRow>
            ))}
          </StyledSettingsPreviewTableBody>
        </StyledSettingsPreviewTableWindow>
      </RecordFieldComponentInstanceContext.Provider>
    </SettingsDataModelLabelIdentifierPreviewContextWrapper>
  );
};
