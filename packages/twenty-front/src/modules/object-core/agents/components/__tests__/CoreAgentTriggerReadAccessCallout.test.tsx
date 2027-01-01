import { i18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { type RoleManifest } from 'twenty-shared/application';

import { CoreAgentTriggerReadAccessCallout } from '@/object-core/agents/components/CoreAgentTriggerReadAccessCallout';
import { coreAgentDraftRoleFamilyState } from '@/object-core/agents/states/coreAgentDraftRoleFamilyState';
import { coreAgentInitialDraftRoleFamilyState } from '@/object-core/agents/states/coreAgentInitialDraftRoleFamilyState';
import { coreAgentNewRoleIdFamilyState } from '@/object-core/agents/states/coreAgentNewRoleIdFamilyState';
import { buildCoreAgentNewRole } from '@/object-core/agents/utils/buildCoreAgentNewRole';
import { type Trigger } from '@/triggers/types/Trigger';
import { buildDefaultCronTriggerSettings } from '@/triggers/utils/buildDefaultCronTriggerSettings';
import { buildDefaultRecordEventTriggerSettings } from '@/triggers/utils/buildDefaultRecordEventTriggerSettings';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import { TriggerType } from '~/generated-metadata/graphql';
import { getJestMetadataAndApolloMocksWrapper } from '~/testing/jest/getJestMetadataAndApolloMocksWrapper';
import { getMockObjectMetadataItemOrThrow } from '~/testing/utils/getMockObjectMetadataItemOrThrow';

const AGENT_ID = 'agent-id';
const ROLE_ID = 'role-id';

const PERSON_OBJECT = getMockObjectMetadataItemOrThrow('person');
const COMPANY_OBJECT = getMockObjectMetadataItemOrThrow('company');

let mockTriggers: Trigger[] = [];

jest.mock('@/triggers/hooks/useTriggersOfTarget', () => ({
  useTriggersOfTarget: () => ({ triggers: mockTriggers, isLoading: false }),
}));

const buildTrigger = (trigger: Partial<Trigger>): Trigger => ({
  __typename: 'Trigger',
  id: 'trigger-id',
  applicationId: 'application-id',
  isActive: true,
  logicFunctionId: null,
  agentId: AGENT_ID,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  type: TriggerType.DATABASE_EVENT,
  settings: buildDefaultRecordEventTriggerSettings({
    objectMetadataId: PERSON_OBJECT.id,
    action: 'created',
  }),
  ...trigger,
});

const NEW_ROLE = buildCoreAgentNewRole({
  roleId: ROLE_ID,
  label: 'Agent role',
  description: '',
});

const buildRoleWithPersonPermissions = (
  personPermissions: object,
): RoleManifest => ({
  ...NEW_ROLE,
  recordsPermissions: {
    ...NEW_ROLE.recordsPermissions,
    objects: [
      {
        objectUniversalIdentifier: PERSON_OBJECT.universalIdentifier,
        ...personPermissions,
      },
    ],
  },
});

const renderCallout = ({
  role = NEW_ROLE,
  isReadOnly = false,
}: { role?: RoleManifest; isReadOnly?: boolean } = {}) => {
  const MetadataWrapper = getJestMetadataAndApolloMocksWrapper({
    apolloMocks: [],
    onInitializeJotaiStore: (store) => {
      store.set(coreAgentNewRoleIdFamilyState.atomFamily(AGENT_ID), ROLE_ID);
      store.set(coreAgentDraftRoleFamilyState.atomFamily(AGENT_ID), role);
      store.set(
        coreAgentInitialDraftRoleFamilyState.atomFamily(AGENT_ID),
        role,
      );
    },
  });

  return render(
    <MetadataWrapper>
      <I18nProvider i18n={i18n}>
        <CoreAgentTriggerReadAccessCallout
          agent={{ id: AGENT_ID, roleId: null }}
          isReadOnly={isReadOnly}
        />
      </I18nProvider>
    </MetadataWrapper>,
  );
};

const getDraftRole = () =>
  jotaiStore.get(coreAgentDraftRoleFamilyState.atomFamily(AGENT_ID));

describe('CoreAgentTriggerReadAccessCallout', () => {
  beforeEach(() => {
    mockTriggers = [buildTrigger({})];
  });

  it('gives read access to the object of the trigger and asks to save', async () => {
    renderCallout();

    expect(screen.getByText("This agent can't see People")).toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: 'Give read access' }),
    );

    expect(getDraftRole().recordsPermissions.objects).toEqual([
      expect.objectContaining({
        objectUniversalIdentifier: PERSON_OBJECT.universalIdentifier,
        canReadAllRecords: true,
      }),
    ]);
    expect(getDraftRole().recordsPermissions.canReadAllRecords).toBe(false);
    expect(screen.getByText('Save to let this agent see People')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();

    act(() =>
      jotaiStore.set(
        coreAgentInitialDraftRoleFamilyState.atomFamily(AGENT_ID),
        getDraftRole(),
      ),
    );

    expect(screen.queryByText(/this agent/i)).not.toBeInTheDocument();
  });

  it('only names the objects the agent cannot see', () => {
    mockTriggers = [
      buildTrigger({}),
      buildTrigger({
        id: 'company-trigger',
        settings: buildDefaultRecordEventTriggerSettings({
          objectMetadataId: COMPANY_OBJECT.id,
          action: 'created',
        }),
      }),
    ];
    renderCallout({
      role: buildRoleWithPersonPermissions({ canReadAllRecords: true }),
    });

    expect(screen.getByText("This agent can't see Companies")).toBeVisible();
  });

  it('warns without offering access when the permissions cannot be changed', () => {
    renderCallout({ isReadOnly: true });

    expect(screen.getByText("This agent can't see People")).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('warns when a record rule does not allow reading', () => {
    renderCallout({
      role: buildRoleWithPersonPermissions({
        rowLevelRecordsPermissions: [
          { universalIdentifier: 'rule', canReadRecords: false },
        ],
      }),
    });

    expect(screen.getByText("This agent can't see People")).toBeVisible();
  });

  it('stays hidden when a record rule allows reading some records', () => {
    renderCallout({
      role: buildRoleWithPersonPermissions({
        rowLevelRecordsPermissions: [
          { universalIdentifier: 'rule', canReadRecords: true },
        ],
      }),
    });

    expect(screen.queryByText(/this agent/i)).not.toBeInTheDocument();
  });

  it.each([
    ['paused', { isActive: false }],
    [
      'on a schedule',
      {
        type: TriggerType.CRON,
        settings: buildDefaultCronTriggerSettings('0 * * * *'),
      },
    ],
  ])('stays hidden when the trigger is %s', (_, trigger) => {
    mockTriggers = [buildTrigger(trigger)];
    renderCallout();

    expect(screen.queryByText(/this agent/i)).not.toBeInTheDocument();
  });
});
