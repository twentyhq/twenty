import { useLingui } from '@lingui/react/macro';
import { type Editor } from '@tiptap/react';
import { useId, useRef } from 'react';
import { isDefined } from 'twenty-shared/utils';
import { IconButton } from 'twenty-ui/components/input';
import { Dropdown } from 'twenty-ui/components/navigation';
import {
  IconAddressBook,
  IconBook,
  IconPaperclip,
  IconPlus,
} from 'twenty-ui/icon';

import { AgentAddMenuRecordsPage } from '@/ai-chat/composer/components/AgentAddMenuRecordsPage';
import { AgentAddMenuSkillsPage } from '@/ai-chat/composer/components/AgentAddMenuSkillsPage';
import { ChatFileInput } from '@/ai-chat/composer/components/ChatFileInput';
import { AI_CHAT_ADD_MENU_PAGE } from '@/ai-chat/composer/constants/AiChatAddMenuPage';
import { DropdownContent } from '@/ui/layout/dropdown/components/DropdownContent';
import { DropdownRoot } from '@/ui/layout/dropdown/components/DropdownRoot';

const AI_CHAT_ADD_MENU_WIDTH_PX = 280;

type AgentAddMenuProps = {
  editor: Editor | null;
};

export const AgentAddMenu = ({ editor }: AgentAddMenuProps) => {
  const { t } = useLingui();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const instanceId = useId();

  return (
    <>
      <ChatFileInput ref={fileInputRef} />
      <DropdownRoot
        dropdownId={`ai-chat-add-menu-${instanceId}`}
        type="menu"
        defaultPage={AI_CHAT_ADD_MENU_PAGE.ROOT}
      >
        <Dropdown.Trigger
          render={
            <IconButton
              variant="ghost"
              size="sm"
              aria-label={t`Add files, records or skills`}
            >
              <IconPlus />
            </IconButton>
          }
        />
        <DropdownContent
          width={AI_CHAT_ADD_MENU_WIDTH_PX}
          side="top"
          align="start"
          sideOffset={8}
          finalFocus={(interaction) =>
            interaction === 'keyboard' && isDefined(editor)
              ? editor.view.dom
              : false
          }
          aria-label={t`Add files, records or skills`}
        >
          <Dropdown.Page id={AI_CHAT_ADD_MENU_PAGE.ROOT} type="menu">
            <Dropdown.Section>
              <Dropdown.ActionItem
                startIcon={<IconPaperclip />}
                onClick={() => {
                  editor?.view.focus();
                  fileInputRef.current?.click();
                }}
              >
                {t`Attach files`}
              </Dropdown.ActionItem>
              <Dropdown.ActionItem
                startIcon={<IconAddressBook />}
                shortcut={['@']}
                page={AI_CHAT_ADD_MENU_PAGE.RECORDS}
              >
                {t`Records`}
              </Dropdown.ActionItem>
              <Dropdown.ActionItem
                startIcon={<IconBook />}
                shortcut={['/']}
                page={AI_CHAT_ADD_MENU_PAGE.SKILLS}
              >
                {t`Skills`}
              </Dropdown.ActionItem>
            </Dropdown.Section>
          </Dropdown.Page>
          <Dropdown.Page id={AI_CHAT_ADD_MENU_PAGE.RECORDS} type="picker">
            <AgentAddMenuRecordsPage editor={editor} />
          </Dropdown.Page>
          <Dropdown.Page id={AI_CHAT_ADD_MENU_PAGE.SKILLS} type="picker">
            <AgentAddMenuSkillsPage editor={editor} />
          </Dropdown.Page>
        </DropdownContent>
      </DropdownRoot>
    </>
  );
};
