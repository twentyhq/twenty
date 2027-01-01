import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { isDefined } from 'twenty-shared/utils';
import { Section } from 'twenty-ui/components/layout';
import { Avatar } from 'twenty-ui/primitives/data-display';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

import { ToastOnQueryErrorEffect } from '@/apollo/components/ToastOnQueryErrorEffect';
import { currentWorkspaceMembersState } from '@/auth/states/currentWorkspaceMembersState';
import { METADATA_SHARE_ACCESS_LEVELS } from '@/metadata-sharing/constants/MetadataShareAccessLevels';
import { SHARED_ITEM_KIND_ICONS } from '@/settings/roles/role-permissions/shared-items/constants/SharedItemKindIcons';
import { useSharedItems } from '@/settings/roles/role-permissions/shared-items/hooks/useSharedItems';
import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { type RecordSharePrincipalInput } from '~/generated-metadata/graphql';
import { getAbsoluteImageUrl } from '~/utils/image/getAbsoluteImageUrl';

type SettingsSharedItemsSectionProps = {
  principal: RecordSharePrincipalInput;
  description: string;
  principalLabelById?: Record<string, string>;
};

export const SettingsSharedItemsSection = ({
  principal,
  description,
  principalLabelById,
}: SettingsSharedItemsSectionProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const currentWorkspaceMembers = useAtomStateValue(
    currentWorkspaceMembersState,
  );
  const { sharedItems, error } = useSharedItems(principal);

  if (sharedItems.length === 0) {
    return <ToastOnQueryErrorEffect error={error} />;
  }

  const hasPrincipalColumn = isDefined(principalLabelById);
  const gridTemplateColumns = hasPrincipalColumn
    ? '1.3fr 1fr 0.8fr 0.7fr'
    : '1fr 1.1fr 0.6fr';

  return (
    <Section.Root>
      <ToastOnQueryErrorEffect error={error} />
      <Section.Header title={t`Shared items`} description={description} />
      <Table>
        <TableRow gridTemplateColumns={gridTemplateColumns}>
          <TableHeader>{t`Name`}</TableHeader>
          <TableHeader>{t`Owner`}</TableHeader>
          {hasPrincipalColumn && <TableHeader>{t`Shared with`}</TableHeader>}
          <TableHeader>{t`Access`}</TableHeader>
        </TableRow>
        <TableBody>
          {sharedItems.map((sharedItem) => {
            const ItemIcon = SHARED_ITEM_KIND_ICONS[sharedItem.metadataName];
            const owner = currentWorkspaceMembers.find(
              ({ id }) => id === sharedItem.ownerWorkspaceMemberId,
            );
            const accessLevel = METADATA_SHARE_ACCESS_LEVELS.options.find(
              ({ value }) => value === sharedItem.accessLevel,
            );

            return (
              <TableRow
                key={sharedItem.id}
                gridTemplateColumns={gridTemplateColumns}
              >
                <TableCell
                  gap={themeCssVariables.spacing[2]}
                  color={themeCssVariables.font.color.primary}
                  overflow="hidden"
                >
                  <ItemIcon
                    size={theme.icon.size.md}
                    stroke={theme.icon.stroke.sm}
                    style={{ flexShrink: 0 }}
                  />
                  <OverflowingTextWithTooltip
                    text={
                      isNonEmptyString(sharedItem.label)
                        ? sharedItem.label
                        : t`Untitled`
                    }
                  />
                </TableCell>
                <TableCell gap={themeCssVariables.spacing[2]} overflow="hidden">
                  {isDefined(owner) ? (
                    <>
                      <Avatar
                        src={getAbsoluteImageUrl(owner.avatarUrl)}
                        colorSeed={owner.id}
                        name={owner.name.firstName}
                        shape="circle"
                        size="md"
                      />
                      <OverflowingTextWithTooltip
                        text={`${owner.name.firstName} ${owner.name.lastName}`}
                      />
                    </>
                  ) : (
                    t`Deleted member`
                  )}
                </TableCell>
                {hasPrincipalColumn && (
                  <TableCell overflow="hidden">
                    <OverflowingTextWithTooltip
                      text={principalLabelById[sharedItem.principalId]}
                    />
                  </TableCell>
                )}
                <TableCell>
                  {isDefined(accessLevel) && t(accessLevel.label)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </Section.Root>
  );
};
