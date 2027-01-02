import { type IconComponent } from 'twenty-ui/icon';

import { TableHeader } from '@/ui/layout/table/components/TableHeader';
import { TableHeaderText } from '@/ui/layout/table/components/TableHeaderText';
import { TableRow } from '@/ui/layout/table/components/TableRow';

type CoreObjectTableHeaderRowProps = {
  gridTemplateColumns: string;
  columns: { label: string; Icon: IconComponent; align?: 'left' | 'right' }[];
};

export const CoreObjectTableHeaderRow = ({
  gridTemplateColumns,
  columns,
}: CoreObjectTableHeaderRowProps) => (
  <TableRow gridTemplateColumns={gridTemplateColumns}>
    {columns.map(({ label, Icon, align }) => (
      <TableHeader key={label} align={align}>
        <Icon size={14} />
        <TableHeaderText>{label}</TableHeaderText>
      </TableHeader>
    ))}
  </TableRow>
);
