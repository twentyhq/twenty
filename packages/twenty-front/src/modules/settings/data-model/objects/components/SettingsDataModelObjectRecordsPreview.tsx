import { styled } from '@linaria/react';
import { type ReactNode } from 'react';
import { useIcons } from 'twenty-ui/icon/provider';
import { Checkbox } from 'twenty-ui/primitives/input';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { useObjectMetadataItems } from '@/object-metadata/hooks/useObjectMetadataItems';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { formatFieldMetadataItemAsFieldDefinition } from '@/object-metadata/utils/formatFieldMetadataItemAsFieldDefinition';
import { useSettingsObjectRecordsPreviewColumns } from '@/settings/data-model/objects/hooks/useSettingsObjectRecordsPreviewColumns';
import { generateDepthRecordGqlFieldsFromFields } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromFields';
import { generateDepthRecordGqlFieldsFromObject } from '@/object-record/graphql/record-gql-fields/utils/generateDepthRecordGqlFieldsFromObject';
import { useFindManyRecords } from '@/object-record/hooks/useFindManyRecords';
import { FieldDisplay } from '@/object-record/record-field/ui/components/FieldDisplay';
import { UpsertRecordsInStoreEffect } from '@/object-record/record-store/components/UpsertRecordsInStoreEffect';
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

const PREVIEW_RECORD_COUNT = 8;

const StyledValueCell = styled(StyledSettingsPreviewTableCell)`
  color: ${themeCssVariables.font.color.primary};
  overflow: hidden;
`;

type SettingsDataModelObjectRecordsPreviewProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  labelIdentifierFieldMetadataItem: FieldMetadataItem;
  fallback: ReactNode;
};

export const SettingsDataModelObjectRecordsPreview = ({
  objectMetadataItem,
  labelIdentifierFieldMetadataItem,
  fallback,
}: SettingsDataModelObjectRecordsPreviewProps) => {
  const theme = useTheme();
  const { getIcon } = useIcons();

  const { objectMetadataItems } = useObjectMetadataItems();
  const { columns } = useSettingsObjectRecordsPreviewColumns({
    objectMetadataItem,
    labelIdentifierFieldMetadataItem,
  });

  const { records, loading } = useFindManyRecords({
    objectNameSingular: objectMetadataItem.nameSingular,
    limit: PREVIEW_RECORD_COUNT,
    recordGqlFields: {
      ...generateDepthRecordGqlFieldsFromObject({
        objectMetadataItems,
        objectMetadataItem,
        depth: 0,
      }),
      ...generateDepthRecordGqlFieldsFromFields({
        objectMetadataItems,
        sourceObjectMetadataItem: objectMetadataItem,
        fields: columns,
        depth: 1,
      }),
    },
  });

  if (!loading && records.length === 0) {
    return fallback;
  }

  return (
    <SettingsDataModelLabelIdentifierPreviewContextWrapper
      objectNameSingular={objectMetadataItem.nameSingular}
      labelIdentifierFieldMetadataItem={labelIdentifierFieldMetadataItem}
    >
      <RecordFieldComponentInstanceContext.Provider
        value={{ instanceId: 'settings-object-records-preview' }}
      >
        <UpsertRecordsInStoreEffect records={records} />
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
