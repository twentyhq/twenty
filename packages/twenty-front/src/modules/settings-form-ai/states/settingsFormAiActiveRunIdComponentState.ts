import { SettingsFormAiComponentInstanceContext } from '@/settings-form-ai/contexts/SettingsFormAiComponentInstanceContext';
import { createAtomComponentState } from '@/ui/utilities/state/jotai/utils/createAtomComponentState';

export const settingsFormAiActiveRunIdComponentState = createAtomComponentState<
  string | null
>({
  key: 'settingsFormAiActiveRunIdComponentState',
  defaultValue: null,
  componentInstanceContext: SettingsFormAiComponentInstanceContext,
});
