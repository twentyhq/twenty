import { SidePanelViewSettingsContexts } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsContexts';
import { SidePanelViewSettingsForm } from '@/side-panel/pages/view-settings/components/SidePanelViewSettingsForm';

export const SidePanelViewSettingsPage = () => (
  <SidePanelViewSettingsContexts>
    <SidePanelViewSettingsForm />
  </SidePanelViewSettingsContexts>
);
