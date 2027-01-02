import { Tag } from 'twenty-ui/primitives/data-display';
import { type ThemeColor } from 'twenty-ui/theme';

type SelectDisplayProps = {
  color: ThemeColor | 'transparent';
  label: string;
};

export const SelectDisplay = ({ color, label }: SelectDisplayProps) => (
  <Tag truncate={false} color={color}>
    {label}
  </Tag>
);
