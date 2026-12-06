import { isNonEmptyString } from '@sniptt/guards';

import { type FieldDisplayValue } from 'src/front-components/types/field-display-value.type';
import { type ViewCardColumn } from 'src/front-components/types/view-card-column.type';
import { type ViewCardData } from 'src/front-components/types/view-card-data.type';
import { type ViewCardRecord } from 'src/front-components/types/view-card-record.type';
import { getFieldDisplayValue } from 'src/front-components/utils/get-field-display-value.util';
import { getRecordLabel } from 'src/front-components/utils/get-record-label.util';
import { SHOW_VIEW_RESULT_COLUMN_LIMIT } from 'src/logic-functions/constants/show-view-result-column-limit';
import { type ShowViewResult } from 'src/logic-functions/types/show-view-result.type';

const toText = (displayValue: FieldDisplayValue): string => {
  switch (displayValue.kind) {
    case 'empty':
      return '';
    case 'text':
      return displayValue.text;
    case 'boolean':
      return displayValue.value ? 'Yes' : 'No';
    case 'links':
      return displayValue.links.map(({ label }) => label).join(', ');
    case 'tags':
      return displayValue.tags.map(({ label }) => label).join(', ');
    case 'records':
      return displayValue.records.map(({ label }) => label).join(', ');
    case 'rating':
      return `${displayValue.value}/${displayValue.maximum}`;
  }
};

const getCellText = ({
  column,
  record,
}: {
  column: ViewCardColumn;
  record: ViewCardRecord;
}): string =>
  column.isLabelIdentifier
    ? getRecordLabel({ record, labelIdentifierField: column.field })
    : toText(
        getFieldDisplayValue({
          field: column.field,
          value: record[column.field.name],
          locale: undefined,
        }),
      );

// Capped so a wide view does not flood the model's context
export const buildShowViewResult = (data: ViewCardData): ShowViewResult => {
  const columns = data.columns.slice(0, SHOW_VIEW_RESULT_COLUMN_LIMIT);

  return {
    viewName: data.viewName,
    objectLabelPlural: data.objectLabelPlural,
    totalCount: data.totalCount,
    columns: columns.map((column) => column.field.label),
    records: data.records.map((record) => ({
      id: record.id,
      values: Object.fromEntries(
        columns
          .map((column) => [
            column.field.label,
            getCellText({ column, record }),
          ])
          .filter(([, text]) => isNonEmptyString(text)),
      ),
    })),
  };
};
