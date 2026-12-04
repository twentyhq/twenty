import { commandMenuTargetObjectPermissionsSelector } from '@/command-menu-item/states/commandMenuTargetObjectPermissionsSelector';
import { type ConditionalAvailabilityCurrentUserContext } from '@/conditional-availability/conditional-availability-user-context/types/ConditionalAvailabilityCurrentUserContext';
import { flatObjectMetadataItemsSelector } from '@/object-metadata/states/flatObjectMetadataItemsSelector';
import { createAtomSelector } from '@/ui/utilities/state/jotai/utils/createAtomSelector';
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
    const { targetObjectReadPermissions, targetObjectWritePermissions } = get(
      commandMenuTargetObjectPermissionsSelector,
    );
    const objectMetadataItems = get(flatObjectMetadataItemsSelector);

    return {
      readableObjectUniversalIdentifiers: objectMetadataItems
        .filter(({ nameSingular }) => targetObjectReadPermissions[nameSingular])
        .map(({ universalIdentifier }) => universalIdentifier),
      updatableObjectUniversalIdentifiers: objectMetadataItems
        .filter(
          ({ nameSingular }) => targetObjectWritePermissions[nameSingular],
        )
        .map(({ universalIdentifier }) => universalIdentifier),
    };
  },
});
