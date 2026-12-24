import { useQuery } from '@apollo/client/react';
import { useLingui } from '@lingui/react/macro';
import { useMemo } from 'react';
import { isDefined } from 'twenty-shared/utils';

import { commandMenuItemsSelector } from '@/command-menu-item/states/commandMenuItemsSelector';
import { navigationMenuItemsSelector } from '@/navigation-menu-item/common/states/navigationMenuItemsSelector';
import { objectMetadataItemsSelector } from '@/object-metadata/states/objectMetadataItemsSelector';
import { pageLayoutsWithRelationsSelector } from '@/page-layout/states/pageLayoutsWithRelationsSelector';
import { getRoleVisibilityLabelMaps } from '@/settings/roles/role-permissions/visibility/utils/getRoleVisibilityLabelMaps';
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
  const pageLayoutsWithRelations = useAtomStateValue(
    pageLayoutsWithRelationsSelector,
  );
  const objectMetadataItems = useAtomStateValue(objectMetadataItemsSelector);
  const views = useAtomStateValue(viewsSelector);

  const { i18n } = useLingui();

  // The section re-renders on every draft role edit; only the inputs below change the rows
  return useMemo(() => {
    if (!isDefined(roleUniversalIdentifier)) {
      return [];
    }

    const { roleLabelByUniversalIdentifier, fieldLabelByUniversalIdentifier } =
      getRoleVisibilityLabelMaps({
        roles: data?.getRoles ?? [],
        objectMetadataItems,
      });

    return getRoleVisibilityItems({
      roleUniversalIdentifier,
      allRoleUniversalIdentifiers: [...roleLabelByUniversalIdentifier.keys()],
      commandMenuItems,
      navigationMenuItems,
      pageLayouts: pageLayoutsWithRelations,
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
  }, [
    roleUniversalIdentifier,
    data,
    commandMenuItems,
    navigationMenuItems,
    pageLayoutsWithRelations,
    objectMetadataItems,
    views,
    i18n.locale,
  ]);
};
