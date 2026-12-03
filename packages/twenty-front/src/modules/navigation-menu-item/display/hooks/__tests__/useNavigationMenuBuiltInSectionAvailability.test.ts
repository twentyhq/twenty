import { renderHook } from '@testing-library/react';

import { useNavigationMenuBuiltInSectionAvailability } from '@/navigation-menu-item/display/hooks/useNavigationMenuBuiltInSectionAvailability';
import { FeatureFlagKey } from '~/generated-metadata/graphql';

let mockFeatureFlagsMap: Record<string, boolean> = {};
let mockPermissionFlagMap: Record<string, boolean> = { AI: true };

jest.mock('@/workspace/hooks/useWorkspaceFeatureFlagsMap', () => ({
  useWorkspaceFeatureFlagsMap: () => mockFeatureFlagsMap,
}));
jest.mock('@/ui/utilities/state/jotai/hooks/useAtomStateValue', () => ({
  useAtomStateValue: () => mockPermissionFlagMap,
}));

describe('useNavigationMenuBuiltInSectionAvailability', () => {
  beforeEach(() => {
    mockPermissionFlagMap = { AI: true };
  });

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

  it('should not offer a chat section without the AI permission', () => {
    mockFeatureFlagsMap = {
      [FeatureFlagKey.IS_AI_CHAT_INBOX_ENABLED]: true,
    };
    mockPermissionFlagMap = { AI: false };

    const { result } = renderHook(() =>
      useNavigationMenuBuiltInSectionAvailability(),
    );

    expect(result.current.isBuiltInSectionAvailable('aiChatChannels')).toBe(
      false,
    );
  });

  it('should not report flags as met for an unknown section', () => {
    const { result } = renderHook(() =>
      useNavigationMenuBuiltInSectionAvailability(),
    );

    expect(result.current.hasBuiltInSectionFeatureFlags('unknown')).toBe(false);
  });
});
