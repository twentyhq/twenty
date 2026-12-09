import { createAtomState } from '@/ui/utilities/state/jotai/utils/createAtomState';

export const settingsFormAiHasSeenIntroState = createAtomState<boolean>({
  key: 'settingsFormAiHasSeenIntroState',
  defaultValue: false,
  useLocalStorage: true,
  localStorageOptions: { getOnInit: true },
});
