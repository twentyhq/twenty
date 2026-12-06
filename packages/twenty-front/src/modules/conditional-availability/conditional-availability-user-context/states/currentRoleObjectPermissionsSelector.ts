import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';
import { flatObjectMetadataItemsSelector } from '@/object-metadata/states/flatObjectMetadataItemsSelector';
import { objectPermissionsByObjectMetadataIdSelector } from '@/object-metadata/states/objectPermissionsByObjectMetadataIdSelector';
import { getObjectPermissionsForObject } from '@/object-metadata/utils/getObjectPermissionsForObject';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
import { canAccessThroughAllRecordsOrRlsPermission } from 'twenty-shared/utils';
import { isDeeplyEqual } from '~/utils/isDeeplyEqual';

export const currentRoleObjectPermissionsSelector = createAtomSelector<
  Pick<
    ConditionalAvailabilityCurrentUserContext['currentRole'],
    'readableObjectUniversalIdentifiers' | 'updatableObjectUniversalIdentifiers'
  >
>({
  key: 'currentRoleObjectPermissionsSelector',
  areEqual: isDeeplyEqual,
  get: ({ get }) => {
    const objectPermissionsByObjectMetadataId = get(
      objectPermissionsByObjectMetadataIdSelector,
    );

    const readableObjectUniversalIdentifiers: string[] = [];
    const updatableObjectUniversalIdentifiers: string[] = [];

    for (const { id, universalIdentifier } of get(
      flatObjectMetadataItemsSelector,
    )) {
      const objectRecordsPermissions = getObjectPermissionsForObject(
        objectPermissionsByObjectMetadataId,
        id,
      );

      if (
        canAccessThroughAllRecordsOrRlsPermission({
          objectRecordsPermissions,
          operationType: 'read',
        })
      ) {
        readableObjectUniversalIdentifiers.push(universalIdentifier);
      }

      if (
        canAccessThroughAllRecordsOrRlsPermission({
          objectRecordsPermissions,
          operationType: 'update',
        })
      ) {
        updatableObjectUniversalIdentifiers.push(universalIdentifier);
      }
    }

    return {
      readableObjectUniversalIdentifiers,
      updatableObjectUniversalIdentifiers,
    };
  },
});
