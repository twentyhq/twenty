import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { type ReactNode } from 'react';
import { Section } from 'twenty-ui/components/layout';
import { themeCssVariables } from 'twenty-ui/theme';

import { Table } from '@/ui/layout/table/components/Table';
import { TableBody } from '@/ui/layout/table/components/TableBody';
import { TableCell } from '@/ui/layout/table/components/TableCell';
import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableRow } from '@/ui/layout/table/components/TableRow';
import { TableSection } from '@/ui/layout/table/components/TableSection';

const GRID_TEMPLATE = '220px 1fr';

const StyledMonoText = styled.span`
  color: ${themeCssVariables.font.color.primary};
  font-family: ${themeCssVariables.code.font.family}, monospace;
  font-size: ${themeCssVariables.font.size.sm};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export type SettingsApplicationDetailRow = {
  label: string;
  value: ReactNode;
  isMonospace?: boolean;
  isMultiline?: boolean;
};

type SettingsApplicationDetailRowsSectionProps = {
  description: string;
  tableSectionTitle?: string;
  rows: SettingsApplicationDetailRow[];
};

export const SettingsApplicationDetailRowsSection = ({
  description,
  tableSectionTitle,
  rows,
}: SettingsApplicationDetailRowsSectionProps) => {
  const { t } = useLingui();
  const tableRows = rows.map(({ label, value, isMonospace, isMultiline }) => (
    <TableRow key={label} gridTemplateColumns={GRID_TEMPLATE}>
      <TableCell color={themeCssVariables.font.color.secondary}>
        {label}
      </TableCell>
      <TableCell
        minWidth="0"
        overflow="hidden"
        height={isMultiline ? 'auto' : undefined}
        padding={isMultiline ? themeCssVariables.spacing[2] : undefined}
      >
        {isMonospace ? <StyledMonoText>{value}</StyledMonoText> : value}
      </TableCell>
    </TableRow>
  ));

  return (
    <Section.Root>
      <Section.Header title={t`Details`} description={description} />
      <Table>
        <TableRow gridTemplateColumns={GRID_TEMPLATE}>
          <TableHeader>{t`Property`}</TableHeader>
          <TableHeader>{t`Value`}</TableHeader>
        </TableRow>
        {isNonEmptyString(tableSectionTitle) ? (
          <TableSection title={tableSectionTitle}>{tableRows}</TableSection>
        ) : (
          <TableBody>{tableRows}</TableBody>
        )}
      </Table>
    </Section.Root>
  );
};
