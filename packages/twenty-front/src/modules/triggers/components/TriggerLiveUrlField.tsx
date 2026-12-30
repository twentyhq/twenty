import { useLingui } from '@lingui/react/macro';
import { IconCopy } from 'twenty-ui/icon';
import { useTheme } from 'twenty-ui/theme';

import { TextInput } from '@/ui/input/components/TextInput';
import { useCopyToClipboard } from '~/hooks/useCopyToClipboard';

type TriggerLiveUrlFieldProps = {
  url: string;
};

export const TriggerLiveUrlField = ({ url }: TriggerLiveUrlFieldProps) => {
  const { t } = useLingui();
  const theme = useTheme();
  const { copyToClipboard } = useCopyToClipboard();

  return (
    <TextInput
      label={t`Live URL`}
      value={url.replace(/^(https?:\/\/)?(www\.)?/, '')}
      RightIcon={() => (
        <IconCopy
          size={theme.icon.size.md}
          color={theme.font.color.secondary}
        />
      )}
      onRightIconClick={() => copyToClipboard(url, t`URL copied to clipboard`)}
      readOnly
      fullWidth
    />
  );
};
