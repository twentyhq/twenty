import { useQuery } from '@apollo/client/react';
import { isDefined } from 'twenty-shared/utils';

import { commandMenuItemsSelector } from '@/command-menu-item/states/commandMenuItemsSelector';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { pageLayoutsWithRelationsSelector } from '@/page-layout/states/pageLayoutsWithRelationsSelector';
import { getRoleVisibilityItems } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityItems';
import { getRoleVisibilityRuleLabel } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityRuleLabel';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { viewsSelector } from '@/views/states/selectors/viewsSelector';
import { GetRolesDocument } from '~/generated-metadata/graphql';

export const useRoleVisibilityItems = ({
  roleUniversalIdentifier,
}: {
  roleUniversalIdentifier: string | null | undefined;
}) => {
  const { data } = useQuery(GetRolesDocument);
  const commandMenuItems = useAtomStateValue(commandMenuItemsSelector);
  const navigationMenuItems = useAtomStateValue(navigationMenuItemsSelector);
  const pageLayouts = useAtomStateValue(pageLayoutsWithRelationsSelector);
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const views = useAtomStateValue(viewsSelector);

  if (!isDefined(roleUniversalIdentifier)) {
    return [];
  }

  // Rules can only name roles assignable to users, as the rule builder offers
  const roleLabelByUniversalIdentifier = new Map(
    (data?.getRoles ?? []).flatMap((role): [string, string][] =>
      role.canBeAssignedToUsers && isDefined(role.universalIdentifier)
        ? [[role.universalIdentifier, role.label]]
        : [],
    ),
  );
  const fieldLabelByUniversalIdentifier = new Map(
    objectMetadataItems.flatMap((objectMetadataItem) =>
      objectMetadataItem.fields.map((field) => [
        field.universalIdentifier,
        field.label,
      ]),
    ),
  );

  return getRoleVisibilityItems({
    roleUniversalIdentifier,
    allRoleUniversalIdentifiers: [...roleLabelByUniversalIdentifier.keys()],
    commandMenuItems,
    navigationMenuItems,
    pageLayouts,
    objectMetadataItems,
    views,
  }).map((item) => ({
    ...item,
    ruleLabel: getRoleVisibilityRuleLabel({
      rule: item.rule,
      roleLabelByUniversalIdentifier,
      fieldLabelByUniversalIdentifier,
    }),
  }));
};
