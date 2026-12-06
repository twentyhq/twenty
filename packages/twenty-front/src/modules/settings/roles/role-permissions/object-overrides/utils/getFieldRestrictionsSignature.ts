import { isDefined } from 'twenty-shared/utils';
import { type FieldPermission } from '~/generated-metadata/graphql';

export const getFieldRestrictionsSignature = (
  fieldPermissions: FieldPermission[],
) =>
  fieldPermissions
    .filter(
      ({ canReadFieldValue, canUpdateFieldValue }) =>
        isDefined(canReadFieldValue) || isDefined(canUpdateFieldValue),
    )
    .map(({ fieldMetadataId, canReadFieldValue, canUpdateFieldValue }) =>
      JSON.stringify([
        fieldMetadataId,
        canReadFieldValue ?? null,
        canUpdateFieldValue ?? null,
      ]),
    )
    .sort();
