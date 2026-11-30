import { useIcons } from 'twenty-ui/icon/provider';

type FieldIconProps = {
  iconName: string | null;
};

export const FieldIcon = ({ iconName }: FieldIconProps) => {
  const { getIcon } = useIcons();
  const Icon = getIcon(iconName, 'IconPencil');

  return (
    <span className="field-icon" aria-hidden>
      <Icon size={16} />
    </span>
  );
};
