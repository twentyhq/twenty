import { useLingui } from '@lingui/react/macro';
import { isDefined } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconVariable } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { useCampaignEmailEditorVariables } from '@/activities/emails/hooks/useCampaignEmailEditorVariables';
import { useUploadEmailImage } from '@/activities/emails/hooks/useUploadEmailImage';
import { EmailHtmlDraggableInsertItem } from '@/side-panel/pages/email-block-settings/components/EmailHtmlDraggableInsertItem';
import { EmailImageInsertItem } from '@/side-panel/pages/email-block-settings/components/EmailImageInsertItem';
import { StyledEmailInsertList } from '@/side-panel/pages/email-block-settings/components/StyledEmailInsertList';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';
import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';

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
    <StyledEmailInsertList>
      <CommandMenuItemSectionGroup heading={t`Content`}>
        <EmailImageInsertItem onImageFilePicked={handleImageFilePicked} />
      </CommandMenuItemSectionGroup>
      <CommandMenuItemSectionGroup heading={t`Variables`}>
        {listVariablesWithExistingFallback().map(
          ({ label, name, rawTemplateVariable }) => (
            <EmailHtmlDraggableInsertItem
              key={name}
              text={rawTemplateVariable}
              Icon={IconVariable}
              label={label}
            >
              <ListItemButton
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
            </EmailHtmlDraggableInsertItem>
          ),
        )}
      </CommandMenuItemSectionGroup>
    </StyledEmailInsertList>
  );
};
