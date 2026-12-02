import { isDefined } from 'twenty-shared/utils';

import { type FlatEntityMaps } from 'src/engine/metadata-modules/flat-entity/types/flat-entity-maps.type';
import { type FlatRole } from 'src/engine/metadata-modules/flat-role/types/flat-role.type';
import {
  PageLayoutWidgetException,
  PageLayoutWidgetExceptionCode,
} from 'src/engine/metadata-modules/page-layout-widget/exceptions/page-layout-widget.exception';

export const resolveAssignableRoleUniversalIdentifiersOrThrow = ({
  roleLabels,
  flatRoleMaps,
}: {
  roleLabels: string[];
  flatRoleMaps: Pick<FlatEntityMaps<FlatRole>, 'byUniversalIdentifier'>;
}): string[] => {
  const assignableFlatRoles = Object.values(
    flatRoleMaps.byUniversalIdentifier,
  ).filter(
    (flatRole): flatRole is FlatRole =>
      isDefined(flatRole) && flatRole.canBeAssignedToUsers,
  );

  return [...new Set(roleLabels)].map((roleLabel) => {
    const flatRole = assignableFlatRoles.find(
      (assignableFlatRole) => assignableFlatRole.label === roleLabel,
    );

    if (!isDefined(flatRole)) {
      throw new PageLayoutWidgetException(
        `Role "${roleLabel}" not found or not assignable to members. Roles: ${assignableFlatRoles.map((assignableFlatRole) => assignableFlatRole.label).join(', ')}.`,
        PageLayoutWidgetExceptionCode.INVALID_PAGE_LAYOUT_WIDGET_DATA,
      );
    }

    return flatRole.universalIdentifier;
  });
};
