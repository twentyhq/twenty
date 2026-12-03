import { renderHook } from '@testing-library/react';

import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

let mockFeatureFlagsMap: Record<string, boolean> = {};

jest.mock('@/workspace/hooks/useWorkspaceFeatureFlagsMap', () => ({
  useWorkspaceFeatureFlagsMap: () => mockFeatureFlagsMap,
}));
jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: () => ({ AI: true }),
}));

describe('useNavigationMenuBuiltInSectionAvailability', () => {
  it('should leave out the chat sections that need the inbox while it is off', () => {
    mockFeatureFlagsMap = {};

    const { result } = renderHook(() =>
      useNavigationMenuBuiltInSectionAvailability(),
    );

    expect(result.current.hasBuiltInSectionFeatureFlags('aiChatChannels')).toBe(
      false,
    );
    expect(result.current.hasBuiltInSectionFeatureFlags('aiChatRecents')).toBe(
      true,
    );
  });

  it('should offer the inbox sections once the inbox is on', () => {
    mockFeatureFlagsMap = {
      [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]: true,
    };

    const { result } = renderHook(() =>
      useNavigationMenuBuiltInSectionAvailability(),
    );

    expect(result.current.hasBuiltInSectionFeatureFlags('aiChatChannels')).toBe(
      true,
    );
    expect(result.current.isBuiltInSectionAvailable('aiChatChannels')).toBe(
      true,
    );
  });
});
