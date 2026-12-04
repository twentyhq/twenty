import { isJevAvailableInWorkspaceSelector } from '@/ai/states/selectors/isJevAvailableInWorkspaceSelector';
import { useSettingsAiAssistantProfile } from '@/settings/ai/hooks/useSettingsAiAssistantProfile';
import { useAtomStateValue } from '@/ui/utilities/state/jotai/hooks/useAtomStateValue';
import { useSettingsAiBehavior } from '@/settings/ai/hooks/useSettingsAiBehavior';
import { SettingsAiBehaviorSection } from '~/pages/settings/ai/components/SettingsAiBehaviorSection';

export const SettingsAiWorkspaceBehaviorSection = () => {
  const {
    directMessageMode,
    inboxMode,
    isLoading,
    isSaving,
    isBehaviorVisible,
    errorMessage,
    saveDirectMessageMode,
    saveInboxMode,
  } = useSettingsAiBehavior();
  const { profile } = useSettingsAiAssistantProfile();
  const isJevAvailableInWorkspace = useAtomStateValue(
    isJevAvailableInWorkspaceSelector,
  );

  if (!isBehaviorVisible) {
    return null;
  }

  return (
    <SettingsAiBehaviorSection
      directMessageMode={directMessageMode}
      inboxMode={inboxMode}
      onDirectMessageModeChange={saveDirectMessageMode}
      onInboxModeChange={saveInboxMode}
      isLoading={isLoading}
      disabled={isSaving}
      errorMessage={errorMessage}
      assistantName={profile?.displayName}
      isJevAvailable={isJevAvailableInWorkspace}
    />
  );
};
