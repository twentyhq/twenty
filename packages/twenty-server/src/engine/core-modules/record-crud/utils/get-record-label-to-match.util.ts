import { isNonEmptyString } from '@sniptt/guards';
import { type ObjectRecord } from 'twenty-shared/types';
import { isDefined } from 'twenty-shared/utils';

import { type ConflictingFieldGroup } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/types/conflicting-field-group.type';
import { getValueFromPath } from 'src/engine/api/common/common-query-runners/common-create-many-query-runner/utils/get-value-from-path.util';
import { normalizeRecordLabel } from 'src/engine/core-modules/record-crud/utils/normalize-record-label.util';

const hasValueForEveryProperty = ({
  record,
  conflictingFieldGroup: { conflictingProperties },
}: {
  record: Partial<ObjectRecord>;
  conflictingFieldGroup: Pick<ConflictingFieldGroup, 'conflictingProperties'>;
}): boolean =>
  conflictingProperties.every(({ fullPath }) => {
    const value = getValueFromPath(record, fullPath);

    return isDefined(value) && value !== '';
  });

export const getRecordLabelToMatch = ({
  record,
  labelFieldName,
  conflictingFieldGroups,
}: {
  record: Partial<ObjectRecord>;
  labelFieldName: string;
  conflictingFieldGroups: ConflictingFieldGroup[];
}): string | undefined => {
  const label = record[labelFieldName];

  if (!isNonEmptyString(label)) {
    return undefined;
  }

  const isIdentifiedByUniqueValue = conflictingFieldGroups.some(
    (conflictingFieldGroup) =>
      hasValueForEveryProperty({ record, conflictingFieldGroup }),
  );

  if (isIdentifiedByUniqueValue) {
    return undefined;
  }

  const normalizedLabel = normalizeRecordLabel(label);

  return isNonEmptyString(normalizedLabel) ? normalizedLabel : undefined;
};
