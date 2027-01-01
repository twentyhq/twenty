import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { IconCircle } from 'twenty-ui/icon';
import { ColorSample } from 'twenty-ui/primitives/data-display';

import { AvatarFieldInputColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputColorPicker';
import { useAvatarFieldInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useAvatarFieldInput';

type AvatarFieldInputBackgroundColorPickerProps = {
  dropdownId: string;
};

export const AvatarFieldInputBackgroundColorPicker = ({
  dropdownId,
}: AvatarFieldInputBackgroundColorPickerProps) => {
  const { t } = useLingui();
  const { currentAvatarValue, changeBackgroundColor } = useAvatarFieldInput();
  const selectedColor = currentAvatarValue.backgroundColor;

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
      onColorChange={changeBackgroundColor}
    />
  );
};
