import { useLingui } from '@lingui/react/macro';
import { IconColorSwatch } from 'twenty-ui/icon';

import { AvatarFieldInputColorPicker } from '@/object-record/record-field/ui/meta-types/input/components/AvatarFieldInputColorPicker';
import { useAvatarFieldInput } from '@/object-record/record-field/ui/meta-types/input/hooks/useAvatarFieldInput';
import { ColoredIcon } from '@/ui/icon/components/ColoredIcon';

type AvatarFieldInputIconColorPickerProps = {
  dropdownId: string;
};

export const AvatarFieldInputIconColorPicker = ({
  dropdownId,
}: AvatarFieldInputIconColorPickerProps) => {
  const { t } = useLingui();
  const { currentAvatarValue, changeIconColor } = useAvatarFieldInput();
  const selectedColor = currentAvatarValue.iconColor;

  return (
    <AvatarFieldInputColorPicker
      dropdownId={dropdownId}
      label={t`Icon color`}
      emptyColorLabel={t`Default`}
      emptyColorIcon={<IconColorSwatch />}
      triggerIcon={<ColoredIcon Icon={IconColorSwatch} color={selectedColor} />}
      selectedColor={selectedColor}
      onColorChange={changeIconColor}
    />
  );
};
