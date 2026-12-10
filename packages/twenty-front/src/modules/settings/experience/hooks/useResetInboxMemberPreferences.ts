import { useSaveInboxMemberPreferences } from '@/settings/experience/hooks/useSaveInboxMemberPreferences';

export const useResetInboxMemberPreferences = () => {
  const { saveInboxMemberPreferences } = useSaveInboxMemberPreferences();

  const resetInboxMemberPreferences = () => saveInboxMemberPreferences({});

  return { resetInboxMemberPreferences };
};
