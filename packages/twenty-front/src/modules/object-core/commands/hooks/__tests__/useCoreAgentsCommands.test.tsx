import { MockedProvider } from '@apollo/client/testing/react';
import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { renderHook } from '@testing-library/react';
import { type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { SOURCE_LOCALE } from 'twenty-shared/translations';
import { ToastProvider } from 'twenty-ui/components/feedback';
import { messages } from '~/locales/generated/en';

import { type CoreAgent } from '@/object-core/agents/types/CoreAgent';
import { CORE_OBJECT_COMMAND_IDS } from '@/object-core/commands/constants/CoreObjectCommandIds';
import { useCoreAgentsCommands } from '@/object-core/commands/hooks/useCoreAgentsCommands';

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
  renderHook(() => useCoreAgentsCommands(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <MockedProvider mocks={[]}>
        <ToastProvider>
          <I18nProvider i18n={i18n}>
            <MemoryRouter initialEntries={['/agent/agent-1']}>
              {children}
            </MemoryRouter>
          </I18nProvider>
        </ToastProvider>
      </MockedProvider>
    ),
  })
    .result.current.selectionCommands.filter(({ isAvailable }) => isAvailable)
    .map(({ id }) => id);

describe('useCoreAgentsCommands', () => {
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
      CORE_OBJECT_COMMAND_IDS.AGENT_TEST,
      CORE_OBJECT_COMMAND_IDS.AGENT_SHARE,
      CORE_OBJECT_COMMAND_IDS.AGENT_DELETE_CURRENT,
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

    expect(renderCommandIds()).toEqual([CORE_OBJECT_COMMAND_IDS.AGENT_SHARE]);
  });

  it('does not offer sharing while sharing is off', () => {
    mockIsMetadataSharingEnabled.mockReturnValue(false);

    expect(renderCommandIds()).not.toContain(
      CORE_OBJECT_COMMAND_IDS.AGENT_SHARE,
    );
  });
});
