import { useTranslate } from 'twenty-sdk/front-component';

import { ViewCardCellValue } from 'src/front-components/components/ViewCardCellValue';
import { ViewCardRecordChip } from 'src/front-components/components/ViewCardRecordChip';
import { type ViewCardColumn } from 'src/front-components/types/view-card-column.type';
import { type ViewCardRecord } from 'src/front-components/types/view-card-record.type';
import { getFieldDisplayValue } from 'src/front-components/utils/get-field-display-value.util';
import { getRecordLabel } from 'src/front-components/utils/get-record-label.util';

type ViewCardTableCellValueProps = {
  column: ViewCardColumn;
  record: ViewCardRecord;
  objectNameSingular: string;
  locale: string | undefined;
};

export const ViewCardTableCellValue = ({
  column,
  record,
  objectNameSingular,
  locale,
}: ViewCardTableCellValueProps) => {
  const { t } = useTranslate();

  if (column.isLabelIdentifier) {
    return (
      <ViewCardRecordChip
        variant="plain"
        record={{
          recordId: record.id,
          objectNameSingular,
          label:
            getRecordLabel({ record, labelIdentifierField: column.field }) ||
            t('Untitled'),
        }}
      />
    );
  }

  return (
    <ViewCardCellValue
      displayValue={getFieldDisplayValue({
        field: column.field,
        value: record[column.field.name],
        locale,
      })}
    />
  );
};
