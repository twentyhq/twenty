import { isNonEmptyString } from '@sniptt/guards';

import { type ViewCardField } from 'src/front-components/types/view-card-field.type';
import { toPlainRecord } from 'src/front-components/utils/to-plain-record.util';

export const getRecordLabel = ({
  record,
  labelIdentifierField,
}: {
  record: Record<string, unknown>;
  labelIdentifierField: Pick<ViewCardField, 'name' | 'type'> | undefined;
}): string => {
  const value = record[labelIdentifierField?.name ?? 'name'];

  if (labelIdentifierField?.type === 'FULL_NAME') {
    const fullName = toPlainRecord(value);

    return [fullName?.firstName, fullName?.lastName]
      .filter(isNonEmptyString)
      .join(' ');
  }

  return isNonEmptyString(value) ? value : '';
};
