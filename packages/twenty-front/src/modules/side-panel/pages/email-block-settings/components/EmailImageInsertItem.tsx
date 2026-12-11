import { useLingui } from '@lingui/react/macro';
import { useRef } from 'react';
import { EMAIL_IMAGE_MIME_TYPES } from 'twenty-shared/constants';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconPhoto } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';

type EmailImageInsertItemProps = {
  onImageFilePicked: (file: File | undefined) => void;
};

export const EmailImageInsertItem = ({
  onImageFilePicked,
}: EmailImageInsertItemProps) => {
  const { t } = useLingui();
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <input
        ref={imageFileInputRef}
        type="file"
        accept={EMAIL_IMAGE_MIME_TYPES.join(',')}
        hidden
        onChange={(event) => {
          onImageFilePicked(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <ListItemButton
        startIcon={
          <ListItemIconContainer>
            <IconPhoto color={themeCssVariables.color.orange9} size={16} />
          </ListItemIconContainer>
        }
        onClick={() => imageFileInputRef.current?.click()}
      >
        {t`Image`}
      </ListItemButton>
    </>
  );
};
