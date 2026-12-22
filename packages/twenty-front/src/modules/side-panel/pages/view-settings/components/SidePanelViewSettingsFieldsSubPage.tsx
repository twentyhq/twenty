import { useLingui } from '@lingui/react/macro';
import { isNonEmptyString } from '@sniptt/guards';
import { useState } from 'react';
import { ListItemButton } from 'twenty-ui/components/navigation';
import { IconEyeOff } from 'twenty-ui/icon';

import { useSidePanelSubPageHistory } from '@/side-panel/hooks/useSidePanelSubPageHistory';
import { SidePanelViewSettingsContexts } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsContexts';
import { SidePanelViewSettingsFieldsContext } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsFieldsContext';
import { SidePanelSubPages } from '@/side-panel/types/SidePanelSubPages';
import { DropdownMenuItemsContainer } from '@/ui/layout/dropdown/components/DropdownMenuItemsContainer';
import { DropdownMenuSearchInput } from '@/ui/layout/dropdown/components/DropdownMenuSearchInput';
import { DropdownMenuSeparator } from '@/ui/layout/dropdown/components/DropdownMenuSeparator';
import { ViewFieldsSearchDropdownSection } from '@/views/components/ViewFieldsSearchDropdownSection';
import { ViewFieldsVisibleDropdownSection } from '@/views/components/ViewFieldsVisibleDropdownSection';

export const SidePanelViewSettingsFieldsSubPage = () => {
  const { t } = useLingui();
  const [searchInput, setSearchInput] = useState('');
  const { navigateToSidePanelSubPage } = useSidePanelSubPageHistory();

  return (
    <SidePanelViewSettingsContexts>
      <SidePanelViewSettingsFieldsContext>
        <DropdownMenuSearchInput
          value={searchInput}
          placeholder={t`Search fields`}
          onChange={(event) => setSearchInput(event.target.value)}
        />
        <DropdownMenuSeparator />
        {isNonEmptyString(searchInput) ? (
          <ViewFieldsSearchDropdownSection searchInput={searchInput} />
        ) : (
          <>
            <ViewFieldsVisibleDropdownSection />
            <DropdownMenuSeparator />
            <DropdownMenuItemsContainer scrollable={false}>
              <ListItemButton
                startIcon={<IconEyeOff />}
                hasSubmenu
                onClick={() =>
                  navigateToSidePanelSubPage(
                    SidePanelSubPages.ViewSettingsHiddenFields,
                  )
                }
              >
                {t`Hidden Fields`}
              </ListItemButton>
            </DropdownMenuItemsContainer>
          </>
        )}
      </SidePanelViewSettingsFieldsContext>
    </SidePanelViewSettingsContexts>
  );
};
