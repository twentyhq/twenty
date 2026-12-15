import { SettingsFormAiComponentInstanceContext } from '@/settings-form-ai/contexts/SettingsFormAiComponentInstanceContext';
import { type SettingsFormAiRun } from '@/settings-form-ai/types/SettingsFormAiRun';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const settingsFormAiActiveRunComponentState =
  createAtomComponentState<SettingsFormAiRun | null>({
    key: 'settingsFormAiActiveRunComponentState',
    defaultValue: null,
    componentInstanceContext: SettingsFormAiComponentInstanceContext,
  });
