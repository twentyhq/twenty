import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { messages } from '~/locales/generated/en';

import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { CORE_AGENT_DELETE_CURRENT_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentDeleteCurrentCommandId';
import { CORE_AGENT_SHARE_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentShareCommandId';
import { CORE_AGENT_TEST_COMMAND_ID } from '@/object-core/commands/constants/CoreAgentTestCommandId';
import { useCoreAgentPageCommands } from '@/object-core/commands/hooks/useCoreAgentPageCommands';

i18n.load({ [SOURCE_LOCALE]: messages });
i18n.activate(SOURCE_LOCALE);

const mockIsMetadataSharingEnabled = jest.fn();
const mockCallerPermissions = jest.fn<CoreAgent['callerPermissions'], []>();

jest.mock('@/object-core/agents/hooks/useCurrentCoreAgent', () => ({
  useCurrentCoreAgent: () => ({
    id: 'agent-1',
    isActive: true,
    callerPermissions: mockCallerPermissions(),
  }),
}));

jest.mock('@/object-core/agents/hooks/useCoreAgentDirtyState', () => ({
  useCoreAgentDirtyState: () => ({ isDirty: false }),
}));

jest.mock('@/object-metadata/hooks/useGetIsMetadataItemCustom', () => ({
  useGetIsMetadataItemCustom: () => () => true,
}));

jest.mock('@/workspace/hooks/useIsFeatureEnabled', () => ({
  useIsFeatureEnabled: () => mockIsMetadataSharingEnabled(),
}));

const renderCommandIds = () =>
  renderHook(() => useCoreAgentPageCommands(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <I18nProvider i18n={i18n}>{children}</I18nProvider>
    ),
  }).result.current.coreAgentPageCommandIds;

describe('useCoreAgentPageCommands', () => {
  beforeEach(() => {
    mockIsMetadataSharingEnabled.mockReturnValue(true);
    mockCallerPermissions.mockReturnValue({
      __typename: 'AgentCallerPermissions',
      canUpdate: true,
      canDelete: true,
      canRun: true,
      canShare: true,
    });
  });

  it('offers testing, sharing and deletion to the creator', () => {
    expect(renderCommandIds()).toEqual([
      CORE_AGENT_TEST_COMMAND_ID,
      CORE_AGENT_SHARE_COMMAND_ID,
      CORE_AGENT_DELETE_CURRENT_COMMAND_ID,
    ]);
  });

  it('only offers what the caller may do on this agent', () => {
    mockCallerPermissions.mockReturnValue({
      __typename: 'AgentCallerPermissions',
      canUpdate: false,
      canDelete: false,
      canRun: false,
      canShare: false,
    });

    expect(renderCommandIds()).toEqual([CORE_AGENT_SHARE_COMMAND_ID]);
  });

  it('does not offer sharing while sharing is off', () => {
    mockIsMetadataSharingEnabled.mockReturnValue(false);

    expect(renderCommandIds()).not.toContain(CORE_AGENT_SHARE_COMMAND_ID);
  });
});
