import { SidePanelViewSettingsContexts } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsContexts';
import { SidePanelViewSettingsFieldsContext } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsFieldsContext';
import { ViewFieldsHiddenDropdownSection } from '@/views/components/ViewFieldsHiddenDropdownSection';

export const SidePanelViewSettingsHiddenFieldsSubPage = () => (
  <SidePanelViewSettingsContexts>
    <SidePanelViewSettingsFieldsContext>
      <ViewFieldsHiddenDropdownSection />
    </SidePanelViewSettingsFieldsContext>
  </SidePanelViewSettingsContexts>
);
