import { isDefined } from 'twenty-shared/utils';

import { type FieldMetadataItem } from '@/object-metadata/types/FieldMetadataItem';
import { type Role } from '~/generated-metadata/graphql';

export const getRoleVisibilityLabelMaps = ({
  roles,
  objectMetadataItems,
}: {
  roles: Pick<Role, 'universalIdentifier' | 'label' | 'canBeAssignedToUsers'>[];
  objectMetadataItems: {
    fields: Pick<FieldMetadataItem, 'universalIdentifier' | 'label'>[];
  }[];
}) => ({
  // Rules can only name roles assignable to users, as the rule builder offers
  roleLabelByUniversalIdentifier: new Map(
    roles.flatMap((role): [string, string][] =>
      role.canBeAssignedToUsers && isDefined(role.universalIdentifier)
        ? [[role.universalIdentifier, role.label]]
        : [],
    ),
  ),
  fieldLabelByUniversalIdentifier: new Map(
    objectMetadataItems.flatMap((objectMetadataItem) =>
      objectMetadataItem.fields.map((field): [string, string] => [
        field.universalIdentifier,
        field.label,
      ]),
    ),
  ),
});
