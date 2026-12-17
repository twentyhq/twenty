import { styled } from '@linaria/react';
import { Checkbox } from 'twenty-ui/primitives/input';
import { themeCssVariables } from 'twenty-ui/theme';

import { AppChip } from '@/applications/components/AppChip';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableRow } from '@/ui/layout/table/components/TableRow';

const StyledName = styled.span`
  color: ${themeCssVariables.font.color.primary};
`;

type SettingsRolePermissionsApplicationTableRowProps = {
  application: { id: string; name: string };
  isChecked: boolean;
  isEditable: boolean;
  onToggle: () => void;
};

export const SettingsRolePermissionsApplicationTableRow = ({
  application,
  isChecked,
  isEditable,
  onToggle,
}: SettingsRolePermissionsApplicationTableRowProps) => (
  <TableRow
    gridAutoColumns="1fr 24px"
    onClick={isEditable ? onToggle : undefined}
    cursor={isEditable ? 'pointer' : 'default'}
  >
    <TableCell gap={themeCssVariables.spacing[2]}>
      <AppChip applicationId={application.id} chipOnly />
      <StyledName>{application.name}</StyledName>
    </TableCell>
    <TableCell
      align="right"
      padding={`0 ${themeCssVariables.spacing[1]} 0 ${themeCssVariables.spacing[2]}`}
      onClick={(event) => event.stopPropagation()}
    >
      <Checkbox
        aria-label={application.name}
        checked={isChecked}
        disabled={!isEditable}
        onCheckedChange={onToggle}
      />
    </TableCell>
  </TableRow>
);
