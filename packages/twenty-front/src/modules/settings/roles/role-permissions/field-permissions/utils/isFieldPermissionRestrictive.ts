import { isDefined } from 'twenty-shared/utils';
import { type FieldPermission } from '~/generated-metadata/graphql';

export const isFieldPermissionRestrictive = ({
  canReadFieldValue,
  canUpdateFieldValue,
}: Pick<FieldPermission, 'canReadFieldValue' | 'canUpdateFieldValue'>) =>
  (isDefined(canReadFieldValue) && !canReadFieldValue) ||
  (isDefined(canUpdateFieldValue) && !canUpdateFieldValue);
