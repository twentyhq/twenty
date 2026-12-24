import { useLingui } from '@lingui/react/macro';
import { IconColorSwatch } from 'twenty-ui/icon';
import { type ThemeColor } from 'twenty-ui/theme';

import { AvatarFieldInputColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputColorPicker';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';

type AvatarFieldInputIconColorPickerProps = {
  dropdownId: string;
  selectedColor: ThemeColor | null;
  onColorChange: (color: ThemeColor | null) => void;
};

export const AvatarFieldInputIconColorPicker = ({
  dropdownId,
  selectedColor,
  onColorChange,
}: AvatarFieldInputIconColorPickerProps) => {
  const { t } = useLingui();

  return (
    <AvatarFieldInputColorPicker
      dropdownId={dropdownId}
      label={t`Icon color`}
      emptyColorLabel={t`Default`}
      emptyColorIcon={<IconColorSwatch />}
      triggerIcon={<ColoredIcon Icon={IconColorSwatch} color={selectedColor} />}
      selectedColor={selectedColor}
      onColorChange={onColorChange}
    />
  );
};
