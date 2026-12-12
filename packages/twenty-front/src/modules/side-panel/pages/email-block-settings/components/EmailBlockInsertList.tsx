import { ListItemIconContainer } from '@/ui/navigation/list-item/components/ListItemIconContainer';
import { useLingui } from '@lingui/react/macro';
import { isNonEmptyArray } from '@sniptt/guards';
import { type Editor, type JSONContent } from '@tiptap/core';
import { isDefined, TIPTAP_NODE_TYPES } from 'twenty-shared/utils';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { type IconComponent, IconVariable } from 'twenty-ui/icon';
import { themeCssVariables } from 'twenty-ui/theme';

import { useCampaignEmailEditorVariables } from '@/activities/emails/hooks/useCampaignEmailEditorVariables';
import { useUploadEmailImage } from '@/activities/emails/hooks/useUploadEmailImage';
import { useLiveEditorState } from '@/advanced-text-editor/hooks/useLiveEditorState';
import { ADVANCED_TEXT_EDITOR_BLOCK_INSERTION_RECIPES } from '@/advanced-text-editor/constants/AdvancedTextEditorBlockInsertionRecipes';
import { ADVANCED_TEXT_EDITOR_TEXT_INSERTION_ITEMS } from '@/advanced-text-editor/constants/AdvancedTextEditorTextInsertionItems';
import { type AdvancedTextEditorBlockInsertionItem } from '@/advanced-text-editor/types/AdvancedTextEditorBlockCatalog';
import { AdvancedTextEditorDraggableContent } from '@/advanced-text-editor/components/AdvancedTextEditorDraggableContent';
import { getPositionAfterCurrentBlock } from '@/advanced-text-editor/utils/getPositionAfterCurrentBlock';
import { insertUploadingImage } from '@/advanced-text-editor/utils/insertUploadingImage';
import { EmailImageInsertItem } from '@/side-panel/pages/email-block-settings/components/EmailImageInsertItem';
import { StyledEmailInsertList } from '@/side-panel/pages/email-block-settings/components/StyledEmailInsertList';
import { CommandMenuItemSectionGroup } from '@/command-menu-item/display/components/CommandMenuItemSectionGroup';
import { useSidePanelMenu } from '@/side-panel/hooks/useSidePanelMenu';

const LAYOUT_NODE_TYPES: string[] = [
  TIPTAP_NODE_TYPES.SECTION,
  TIPTAP_NODE_TYPES.COLUMNS,
  TIPTAP_NODE_TYPES.DIVIDER,
];

type DraggableInsertItem = {
  id: string;
  Icon: IconComponent;
  iconColor: string;
  label: string;
  content: JSONContent;
};

type EmailBlockInsertListProps = {
  editor: Editor;
};

export const EmailBlockInsertList = ({ editor }: EmailBlockInsertListProps) => {
  const { i18n, t } = useLingui();
  const { listVariablesWithExistingFallback } =
    useCampaignEmailEditorVariables();
  const variablesWithExistingFallback = useLiveEditorState(editor, () =>
    listVariablesWithExistingFallback(),
  );
  const { uploadEmailImage } = useUploadEmailImage();
  const { closeSidePanelMenu } = useSidePanelMenu();

  const insertContent = (content: JSONContent) => {
    editor
      .chain()
      .focus()
      .insertContentAt(getPositionAfterCurrentBlock(editor.state), content)
      .scrollIntoView()
      .run();
    closeSidePanelMenu();
  };

  const handleImageFilePicked = (file: File | undefined) => {
    if (isDefined(file)) {
      insertUploadingImage({ editor, file, onImageUpload: uploadEmailImage });
      closeSidePanelMenu();
    }
  };

  const renderDraggableItem = ({
    id,
    Icon,
    iconColor,
    label,
    content,
  }: DraggableInsertItem) => (
    <AdvancedTextEditorDraggableContent
      key={id}
      editor={editor}
      content={content}
      Icon={Icon}
      label={label}
    >
      <ListItemButton
        startIcon={
          <ListItemIconContainer>
            <Icon color={iconColor} size={16} />
          </ListItemIconContainer>
        }
        onClick={() => insertContent(content)}
      >
        {label}
      </ListItemButton>
    </AdvancedTextEditorDraggableContent>
  );

  const renderInsertionItems = ({
    items,
    iconColor,
  }: {
    items: Pick<
      AdvancedTextEditorBlockInsertionItem,
      'id' | 'title' | 'icon' | 'createContent'
    >[];
    iconColor: string;
  }) =>
    items.map(({ id, title, icon, createContent }) =>
      renderDraggableItem({
        id,
        Icon: icon,
        iconColor,
        label: i18n._(title),
        content: createContent((message) => i18n._(message)),
      }),
    );

  return (
    <StyledEmailInsertList>
      <CommandMenuItemSectionGroup heading={t`Text`}>
        {renderInsertionItems({
          items: ADVANCED_TEXT_EDITOR_TEXT_INSERTION_ITEMS,
          iconColor: themeCssVariables.color.gray9,
        })}
      </CommandMenuItemSectionGroup>
      <CommandMenuItemSectionGroup heading={t`Layout`}>
        {renderInsertionItems({
          items: ADVANCED_TEXT_EDITOR_BLOCK_INSERTION_RECIPES.filter(
            ({ nodeType }) => LAYOUT_NODE_TYPES.includes(nodeType),
          ),
          iconColor: themeCssVariables.color.green9,
        })}
      </CommandMenuItemSectionGroup>
      <CommandMenuItemSectionGroup heading={t`Content`}>
        <EmailImageInsertItem onImageFilePicked={handleImageFilePicked} />
        {renderInsertionItems({
          items: ADVANCED_TEXT_EDITOR_BLOCK_INSERTION_RECIPES.filter(
            ({ nodeType }) => !LAYOUT_NODE_TYPES.includes(nodeType),
          ),
          iconColor: themeCssVariables.color.orange9,
        })}
      </CommandMenuItemSectionGroup>
      {isNonEmptyArray(variablesWithExistingFallback) && (
        <CommandMenuItemSectionGroup heading={t`Variables`}>
          {variablesWithExistingFallback.map(
            ({ label, name, rawTemplateVariable }) =>
              renderDraggableItem({
                id: name,
                Icon: IconVariable,
                iconColor: themeCssVariables.color.blue9,
                label,
                content: {
                  type: TIPTAP_NODE_TYPES.VARIABLE_TAG,
                  attrs: { variable: rawTemplateVariable },
                },
              }),
          )}
        </CommandMenuItemSectionGroup>
      )}
    </StyledEmailInsertList>
  );
};
