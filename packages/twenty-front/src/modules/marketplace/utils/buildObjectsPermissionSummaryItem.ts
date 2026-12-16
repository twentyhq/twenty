import { type PermissionSummaryEntry } from '@/marketplace/types/PermissionSummaryEntry';
import { type PermissionSummaryItem } from '@/marketplace/types/PermissionSummaryItem';
import { getRecordAccessLabel } from '@/marketplace/utils/getRecordAccessLabel';
import { plural } from '@lingui/core/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconAddressBook } from 'twenty-ui/icon';

export const buildObjectsPermissionSummaryItem = ({
  entry: { access, objectUniversalIdentifiers },
  objectLabelsByUniversalIdentifier,
}: {
  entry: Pick<
    Extract<PermissionSummaryEntry, { type: 'objects' }>,
    'access' | 'objectUniversalIdentifiers'
  >;
  objectLabelsByUniversalIdentifier: Record<string, string>;
}): PermissionSummaryItem | undefined => {
  const label = getRecordAccessLabel({
    access,
    target: plural(objectUniversalIdentifiers.length, {
      one: '# object',
      other: '# objects',
    }),
  });

  if (!isDefined(label)) {
    return undefined;
  }

  const resolvedLabels = objectUniversalIdentifiers
    .filter((objectUniversalIdentifier) =>
      Object.hasOwn(
        objectLabelsByUniversalIdentifier,
        objectUniversalIdentifier,
      ),
    )
    .map(
      (objectUniversalIdentifier) =>
        objectLabelsByUniversalIdentifier[objectUniversalIdentifier],
    );

  if (resolvedLabels.length === 0) {
    return { Icon: IconAddressBook, label };
  }

  const unresolvedCount =
    objectUniversalIdentifiers.length - resolvedLabels.length;

  const detailsTitle =
    getRecordAccessLabel({
      access,
      target: plural(objectUniversalIdentifiers.length, {
        one: '# object record:',
        other: '# object records:',
      }),
    }) ?? label;

  return {
    Icon: IconAddressBook,
    label,
    details: {
      title: detailsTitle,
      items: [
        ...resolvedLabels,
        ...(unresolvedCount > 0
          ? [
              plural(unresolvedCount, {
                one: '# other object',
                other: '# other objects',
              }),
            ]
          : []),
      ],
    },
  };
};
