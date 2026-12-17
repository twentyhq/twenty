import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import {
  CommonQueryRunnerException,
  CommonQueryRunnerExceptionCode,
} from 'src/engine/api/common/common-query-runners/errors/common-query-runner.exception';
import { type RecordInput } from 'src/engine/core-modules/actor/services/actor-from-auth-context.service';

export const assertFieldIsDefinedOnCreationOrThrow = ({
  objectName,
  fieldName,
  records,
}: {
  objectName: string;
  fieldName: string;
  records: RecordInput[];
}): void => {
  if (records.some((record) => !isDefined(record[fieldName]))) {
    throw new CommonQueryRunnerException(
      `Field "${fieldName}" is required when creating or upserting a ${objectName} record.`,
      CommonQueryRunnerExceptionCode.INVALID_ARGS_DATA,
      { userFriendlyMessage: msg`A required field is missing.` },
    );
  }
};
