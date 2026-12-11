import { styled } from '@linaria/react';
import { useLingui } from '@lingui/react/macro';
import { useRef } from 'react';
import { EMAIL_IMAGE_MIME_TYPES } from 'twenty-shared/constants';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconPhoto, IconVariable } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { useCampaignEmailEditorVariables } from '@/activities/emails/hooks/useCampaignEmailEditorVariables';
import { useUploadEmailImage } from '@/activities/emails/hooks/useUploadEmailImage';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';

const StyledList = styled.div`
  display: flex;
  flex-direction: column;
  height: 100%;
  overflow-y: auto;
  padding: ${themeCssVariables.spacing[2]};
`;

// Built through the DOM so the uploaded URL is escaped like any attribute.
const buildImageHtml = (url: string) => {
  const image = document.createElement('img');

  image.src = url;
  image.alt = '';
  image.style.maxWidth = '100%';

  return image.outerHTML;
};

type EmailHtmlInsertListProps = {
  insertAtCursor: (text: string) => void;
};

export const EmailHtmlInsertList = ({
  insertAtCursor,
}: EmailHtmlInsertListProps) => {
  const { t } = useLingui();
  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const { listVariablesWithExistingFallback } =
    useCampaignEmailEditorVariables();
  const { uploadEmailImage } = useUploadEmailImage();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const insert = (text: string) => {
    insertAtCursor(text);
    closeSidePanelMenu();
  };

  const handleImageFilePicked = async (file: File | undefined) => {
    if (!isDefined(file)) {
      return;
    }

    // useUploadEmailImage has already told the member why an upload failed.
    const uploadedImage = await uploadEmailImage(file).catch(() => undefined);

    if (isDefined(uploadedImage)) {
      insert(buildImageHtml(uploadedImage.url));
    }
  };

  return (
    <StyledList>
      <input
        ref={imageFileInputRef}
        type="file"
        accept={EMAIL_IMAGE_MIME_TYPES.join(',')}
        hidden
        onChange={(event) => {
          handleImageFilePicked(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
      <CommandMenuItemSectionGroup heading={t`Content`}>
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
      </CommandMenuItemSectionGroup>
      <CommandMenuItemSectionGroup heading={t`Variables`}>
        {listVariablesWithExistingFallback().map(
          ({ label, name, rawTemplateVariable }) => (
            <ListItemButton
              key={name}
              startIcon={
                <ListItemIconContainer>
                  <IconVariable
                    color={themeCssVariables.color.blue9}
                    size={16}
                  />
                </ListItemIconContainer>
              }
              onClick={() => insert(rawTemplateVariable)}
            >
              {label}
            </ListItemButton>
          ),
        )}
      </CommandMenuItemSectionGroup>
    </StyledList>
  );
};
