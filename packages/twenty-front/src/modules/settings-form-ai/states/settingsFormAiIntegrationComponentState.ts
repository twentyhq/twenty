import { SettingsFormAiComponentInstanceContext } from '@/settings-form-ai/contexts/SettingsFormAiComponentInstanceContext';
import { type SettingsFormAiIntegration } from '@/settings-form-ai/types/SettingsFormAiIntegration';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const settingsFormAiIntegrationComponentState =
  createAtomComponentState<SettingsFormAiIntegration | null>({
    key: 'settingsFormAiIntegrationComponentState',
    defaultValue: null,
    componentInstanceContext: SettingsFormAiComponentInstanceContext,
  });
