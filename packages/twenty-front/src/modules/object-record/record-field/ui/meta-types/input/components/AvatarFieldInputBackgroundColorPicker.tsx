import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconCircle } from 'twenty-ui/icon';
import { ColorSample } from 'twenty-ui/primitives/data-display';
import { type ThemeColor } from 'twenty-ui/theme';

import { AvatarFieldInputColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputColorPicker';

type AvatarFieldInputBackgroundColorPickerProps = {
  dropdownId: string;
  selectedColor: ThemeColor | null;
  onColorChange: (color: ThemeColor | null) => void;
};

export const AvatarFieldInputBackgroundColorPicker = ({
  dropdownId,
  selectedColor,
  onColorChange,
}: AvatarFieldInputBackgroundColorPickerProps) => {
  const { t } = useLingui();

  return (
    <AvatarFieldInputColorPicker
      dropdownId={dropdownId}
      label={t`Background color`}
      emptyColorLabel={t`No background`}
      emptyColorIcon={<IconCircle />}
      triggerIcon={
        isDefined(selectedColor) ? (
          <ColorSample colorName={selectedColor} size="md" />
        ) : (
          <IconCircle />
        )
      }
      selectedColor={selectedColor}
      onColorChange={onColorChange}
    />
  );
};
