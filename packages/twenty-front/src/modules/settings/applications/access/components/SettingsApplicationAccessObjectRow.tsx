import { ObjectMetadataIcon } from '@/object-metadata/components/ObjectMetadataIcon';
import { type EnrichedObjectMetadataItem } from '@/object-metadata/types/EnrichedObjectMetadataItem';
import { SettingsApplicationAccessOperationRow } from '@/settings/applications/access/components/SettingsApplicationAccessOperationRow';
import { type ApplicationAccessOperations } from '@/settings/applications/access/types/ApplicationAccessOperations';
import { getNextApplicationAccessOperations } from '@/settings/applications/access/utils/getNextApplicationAccessOperations';
import { OBJECT_OVERRIDE_PANEL_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverridePanelGridTemplateColumns';
import { OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS } from '@/settings/roles/role-permissions/object-overrides/constants/ObjectOverrideTableGridTemplateColumns';
import { type SettingsRoleObjectPermissionKey } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionIconConfig';
import { SETTINGS_ROLE_OBJECT_PERMISSION_KEYS } from '@/settings/roles/role-permissions/object-overrides/constants/SettingsRoleObjectPermissionKeys';
import { useObjectDisabledOperations } from '@/settings/roles/role-permissions/object-overrides/hooks/useObjectDisabledOperations';
import { getObjectOperationsSummary } from '@/settings/roles/role-permissions/object-overrides/utils/getObjectOperationsSummary';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useState } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { LightIconButton } from 'twenty-ui/components/input';
import { IconChevronDown, IconChevronUp, IconTrash } from 'twenty-ui/icon';
import { Collapsible } from 'twenty-ui/primitives/layout';
import { Card } from 'twenty-ui/primitives/surfaces';
import { OverflowingTextWithTooltip } from 'twenty-ui/primitives/typography';
import { themeCssVariables, useTheme } from 'twenty-ui/theme';

const StyledObjectName = styled.div`
  color: ${themeCssVariables.font.color.primary};
  flex-shrink: 0;
`;

const StyledPanel = styled.div`
  margin: calc(
      ${themeCssVariables.spacing[2]} + ${themeCssVariables.spacing['0.5']}
    )
    0 ${themeCssVariables.spacing[2]};
`;

const StyledAllRecordsHeader = styled.div`
  padding-top: ${themeCssVariables.spacing[2]};
`;

type SettingsApplicationAccessObjectRowProps = {
  objectMetadataItem: EnrichedObjectMetadataItem;
  access: ApplicationAccessOperations;
  isEditable: boolean;
  onChange: (operations: SettingsRoleObjectPermissionKey[]) => void;
  onRemove: () => void;
};

export const SettingsApplicationAccessObjectRow = ({
  objectMetadataItem,
  access,
  isEditable,
  onChange,
  onRemove,
}: SettingsApplicationAccessObjectRowProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const [isExpanded, setIsExpanded] = useState(false);
  const { disabledOperations, getDisabledOperationReason } =
    useObjectDisabledOperations(objectMetadataItem);

  const { granted, required } = access;
  const isPending = required.some((operation) => !granted.includes(operation));
  const isRequested = required.length > 0;
  const isExtended = granted.some((operation) => !required.includes(operation));

  const origin = isPending
    ? t`Pending approval`
    : isRequested
      ? isExtended
        ? t`Requested by the app · extended`
        : t`Requested by the app`
      : t`Added`;

  const { label: accessLabel, Icon: AccessIcon } = getObjectOperationsSummary({
    operations: granted.filter(
      (operation) => !disabledOperations.includes(operation),
    ),
    isAdvanced: false,
  });

  const getOperationHint = (operation: SettingsRoleObjectPermissionKey) => {
    const disabledReason = getDisabledOperationReason(operation);

    if (isDefined(disabledReason)) {
      return disabledReason;
    }

    if (!required.includes(operation)) {
      return undefined;
    }

    return granted.includes(operation)
      ? t`Requested by the app`
      : t`Waiting for an admin to approve`;
  };

  const handleToggle = (operation: SettingsRoleObjectPermissionKey) =>
    onChange(
      getNextApplicationAccessOperations({
        access,
        disabledOperations,
        nextOperations: granted.includes(operation)
          ? granted.filter((grantedOperation) => grantedOperation !== operation)
          : [...granted, operation],
      }),
    );

  const handleToggleExpanded = () => setIsExpanded(!isExpanded);

  const ChevronIcon = isExpanded ? IconChevronUp : IconChevronDown;

  return (
    <Collapsible.Root open={isExpanded}>
      <TableRow
        gridTemplateColumns={OBJECT_OVERRIDE_TABLE_GRID_TEMPLATE_COLUMNS}
        isExpanded={isExpanded}
        onClick={handleToggleExpanded}
        ariaExpanded={isExpanded}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            handleToggleExpanded();
          }
        }}
      >
        <TableCell gap={themeCssVariables.spacing[2]} overflow="hidden">
          <ObjectMetadataIcon
            objectMetadataItem={objectMetadataItem}
            size={theme.icon.size.md}
            stroke={theme.icon.stroke.sm}
          />
          <StyledObjectName>{objectMetadataItem.labelPlural}</StyledObjectName>
          <OverflowingTextWithTooltip color="tertiary" text={`· ${origin}`} />
        </TableCell>
        <TableCell gap={themeCssVariables.spacing[1]}>
          <AccessIcon size={theme.icon.size.sm} stroke={theme.icon.stroke.sm} />
          {accessLabel}
        </TableCell>
        <TableCell align="right" color={themeCssVariables.font.color.tertiary}>
          <ChevronIcon size={theme.icon.size.md} />
        </TableCell>
      </TableRow>
      <Collapsible.Panel dimension="height">
        <StyledPanel>
          <Card.Root variant="compact">
            <Card.Content>
              <StyledAllRecordsHeader>
                <TableRow
                  gridTemplateColumns={
                    OBJECT_OVERRIDE_PANEL_GRID_TEMPLATE_COLUMNS
                  }
                >
                  <TableHeader>{t`All records`}</TableHeader>
                  <TableHeader>{t`Allows`}</TableHeader>
                  <TableHeader
                    align="right"
                    padding={`0 ${themeCssVariables.spacing[1]} 0 0`}
                  >
                    {isEditable && !isRequested && (
                      <LightIconButton
                        aria-label={t`Remove ${objectMetadataItem.labelPlural}`}
                        onClick={onRemove}
                      >
                        <IconTrash />
                      </LightIconButton>
                    )}
                  </TableHeader>
                </TableRow>
              </StyledAllRecordsHeader>
              <TableBody>
                {SETTINGS_ROLE_OBJECT_PERMISSION_KEYS.map((operation) => (
                  <SettingsApplicationAccessOperationRow
                    key={operation}
                    operation={operation}
                    isChecked={
                      granted.includes(operation) &&
                      !disabledOperations.includes(operation)
                    }
                    isLocked={
                      !isEditable ||
                      required.includes(operation) ||
                      disabledOperations.includes(operation)
                    }
                    hint={getOperationHint(operation)}
                    onToggle={() => handleToggle(operation)}
                  />
                ))}
              </TableBody>
            </Card.Content>
          </Card.Root>
        </StyledPanel>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
};
