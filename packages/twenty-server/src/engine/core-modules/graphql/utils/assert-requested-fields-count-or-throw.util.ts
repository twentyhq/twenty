import { msg } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';

import { UserInputError } from 'src/engine/core-modules/graphql/utils/graphql-errors.util';

export const assertRequestedFieldsCountOrThrow = ({
  requestedFieldsCount,
  maximumAllowedFields,
}: {
  requestedFieldsCount: number;
  maximumAllowedFields: number | undefined;
}): void => {
  if (
    isDefined(maximumAllowedFields) &&
    requestedFieldsCount > maximumAllowedFields
  ) {
    throw new UserInputError(
      `Query too complex - Too many fields requested: ${requestedFieldsCount} - Maximum allowed fields: ${maximumAllowedFields}`,
      {
        userFriendlyMessage: msg`The request is too complex to process. Please try reducing the amount of requested fields.`,
      },
    );
  }
};
