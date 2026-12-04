import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, graphql } from 'msw';
import { getWorker } from 'msw-storybook-addon';
import { expect, userEvent, within } from 'storybook/test';

import { isGoogleMessagingEnabledState } from '@/client-config/states/isGoogleMessagingEnabledState';
import { metadataStoreState } from '@/metadata-store/states/metadataStoreState';
import { jotaiStore } from '@/ui/utilities/state/jotai/jotaiStore';
import {
  ApplicationLifecycleOperation,
  ApplicationRegistrationSourceType,
  ApplicationVariableScope,
  JobState,
} from '~/generated-metadata/graphql';
import { SettingsApplicationsInstalledAppsSection } from '@/settings/applications/components/SettingsApplicationsInstalledAppsSection';
import { ComponentWithRouterDecorator } from '~/testing/decorators/ComponentWithRouterDecorator';
import { mockedApolloClient } from '~/testing/mockedApolloClient';

const buildApplicationVariable = ({
  key,
  value,
  scope,
}: {
  key: string;
  value: string;
  scope: ApplicationVariableScope;
}) => ({
  __typename: 'ApplicationVariable',
  id: `${key}-id`,
  key,
  label: key,
  value,
  isRequired: true,
  isDeprecated: false,
  scope,
});

const buildApplication = ({
  id,
  name,
  description,
  latestAvailableVersion,
}: {
  id: string;
  name: string;
  description: string;
  latestAvailableVersion: string;
}) => ({
  __typename: 'Application',
  id,
  name,
  description,
  logoUrl: null,
  version: '1.0.0',
  universalIdentifier: `${id}-universal-identifier`,
  applicationRegistrationId: `${id}-registration-id`,
  applicationRegistration: {
    __typename: 'ApplicationRegistrationSummary',
    id: `${id}-registration-id`,
    latestAvailableVersion,
    sourceType: ApplicationRegistrationSourceType.NPM,
  },
  requestedRoleId: null,
});

const RECORDER_APPLICATION = buildApplication({
  id: 'recorder-application-id',
  name: 'Recorder',
  description: 'Records your meetings',
  latestAvailableVersion: '1.1.0',
});

const ACME_APPLICATION = buildApplication({
  id: 'acme-application-id',
  name: 'Acme Sync',
  description: 'Keeps Acme in sync',
  latestAvailableVersion: '1.1.0',
});

const NOTES_APPLICATION = buildApplication({
  id: 'notes-application-id',
  name: 'Notes',
  description: 'Shares meeting notes',
  latestAvailableVersion: '1.0.0',
});

const APPLICATIONS = [
  RECORDER_APPLICATION,
  ACME_APPLICATION,
  NOTES_APPLICATION,
];

const APPLICATIONS_FOR_STATUS = [
  {
    __typename: 'Application',
    id: RECORDER_APPLICATION.id,
    applicationVariables: [
      buildApplicationVariable({
        key: 'RECORDER_API_KEY',
        value: '',
        scope: ApplicationVariableScope.WORKSPACE,
      }),
    ],
  },
  {
    __typename: 'Application',
    id: ACME_APPLICATION.id,
    applicationVariables: [],
  },
  {
    __typename: 'Application',
    id: NOTES_APPLICATION.id,
    applicationVariables: [
      buildApplicationVariable({
        key: 'NOTES_API_KEY',
        value: '********',
        scope: ApplicationVariableScope.WORKSPACE,
      }),
      buildApplicationVariable({
        key: 'PERSONAL_TOKEN',
        value: '',
        scope: ApplicationVariableScope.USER,
      }),
    ],
  },
];

const buildLifecycleJob = ({
  universalIdentifier,
  operation,
  progress,
}: {
  universalIdentifier: string;
  operation: ApplicationLifecycleOperation;
  progress: number | null;
}) => ({
  __typename: 'ApplicationLifecycleJob',
  universalIdentifier,
  operation,
  jobStatus: {
    __typename: 'JobStatus',
    jobId: `${operation.toLowerCase()}-application.workspace-id.${universalIdentifier}-0b1c2d3e-4f50-4617-8293-a4b5c6d7e8f9`,
    state: JobState.ACTIVE,
    progress,
  },
});

const SLACK_MARKETPLACE_APP = {
  __typename: 'MarketplaceApp',
  id: 'slack-universal-identifier',
  name: 'Slack',
  description: 'Your CRM, in the conversation.',
  author: 'Twenty',
  category: 'Communication',
  logoUrl: null,
  connectUrl: null,
  sourcePackage: null,
  isListed: true,
  hasMcpServers: false,
};

const mockLifecycleJobs = () => {
  getWorker().use(
    graphql.query('FindApplicationLifecycleJobs', () =>
      HttpResponse.json({
        data: {
          findApplicationLifecycleJobs: [
            buildLifecycleJob({
              universalIdentifier: ACME_APPLICATION.universalIdentifier,
              operation: ApplicationLifecycleOperation.UPGRADE,
              progress: 42,
            }),
            buildLifecycleJob({
              universalIdentifier: SLACK_MARKETPLACE_APP.id,
              operation: ApplicationLifecycleOperation.INSTALL,
              progress: null,
            }),
          ],
        },
      }),
    ),
    graphql.query('FindManyMarketplaceApps', () =>
      HttpResponse.json({
        data: { findManyMarketplaceApps: [SLACK_MARKETPLACE_APP] },
      }),
    ),
  );
};

const STATUS_LOAD_ERROR_MESSAGE =
  'App configuration could not be loaded. Check your connection and try again.';

const failNextStatusRequest = () => {
  getWorker().use(
    graphql.query(
      'FindManyApplicationsForStatus',
      () =>
        HttpResponse.json({
          errors: [
            {
              message: 'Internal server error',
              extensions: { code: 'INTERNAL_SERVER_ERROR' },
            },
          ],
        }),
      { once: true },
    ),
  );
};

const seedInstalledTabStory = () => {
  jotaiStore.set(isGoogleMessagingEnabledState.atom, true);
  jotaiStore.set(metadataStoreState.atomFamily('applications'), {
    current: APPLICATIONS.map(
      ({
        id,
        universalIdentifier,
        name,
        description,
        version,
        applicationRegistrationId,
      }) => ({
        id,
        universalIdentifier,
        name,
        description,
        version,
        applicationRegistrationId,
      }),
    ),
    draft: [],
    status: 'up-to-date',
  });
};

const meta: Meta<typeof SettingsApplicationsInstalledAppsSection> = {
  title:
    'Modules/Settings/Applications/SettingsApplicationsInstalledAppsSection',
  component: SettingsApplicationsInstalledAppsSection,
  decorators: [ComponentWithRouterDecorator],
  beforeEach: async () => {
    await mockedApolloClient.clearStore();
  },
  parameters: {
    msw: {
      handlers: [
        graphql.query('FindManyApplications', () =>
          HttpResponse.json({ data: { findManyApplications: APPLICATIONS } }),
        ),
        graphql.query('FindManyApplicationsForStatus', () =>
          HttpResponse.json({
            data: { findManyApplications: APPLICATIONS_FOR_STATUS },
          }),
        ),
        graphql.query('FindApplicationLifecycleJobs', () =>
          HttpResponse.json({ data: { findApplicationLifecycleJobs: [] } }),
        ),
      ],
    },
  },
};

export default meta;

type Story = StoryObj<typeof SettingsApplicationsInstalledAppsSection>;

export const ShowsStatusInPlaceOfTypeWithAppPreferences: Story = {
  beforeEach: () => seedInstalledTabStory(),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const recorderRow = await canvas.findByRole('link', { name: /Recorder/ });

    expect(
      await within(recorderRow).findByText('Setup incomplete'),
    ).toBeVisible();
    expect(within(recorderRow).getByText('NPM')).not.toBeVisible();
    expect(recorderRow).not.toHaveTextContent('Update');
    expect(canvas.getByText('Type')).toBeVisible();
    expect(canvas.queryByText('Status')).not.toBeInTheDocument();

    const acmeRow = canvas.getByRole('link', { name: /Acme Sync/ });

    expect(within(acmeRow).getByText('Update')).toBeVisible();
    expect(within(acmeRow).getByText('NPM')).not.toBeVisible();

    const notesRow = canvas.getByRole('link', { name: /Notes/ });

    expect(within(notesRow).getByText('NPM')).toBeVisible();
    expect(notesRow).not.toHaveTextContent('Setup incomplete');
    expect(notesRow).not.toHaveTextContent('Update');

    const gmailRow = canvas.getByRole('link', { name: /Gmail and Calendar/ });

    expect(within(gmailRow).getByText('Built-in')).toBeVisible();
    expect(gmailRow).not.toHaveTextContent('Setup incomplete');
  },
};

export const KeepsUpdateAndShowsErrorWhenConfigurationFailsToLoad: Story = {
  beforeEach: () => {
    seedInstalledTabStory();
    failNextStatusRequest();
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    expect(await canvas.findByText(STATUS_LOAD_ERROR_MESSAGE)).toBeVisible();
    expect(canvas.queryByText('Setup incomplete')).not.toBeInTheDocument();
    expect(
      await within(canvas.getByRole('link', { name: /Acme Sync/ })).findByText(
        'Update',
      ),
    ).toBeVisible();
    expect(canvas.getByRole('link', { name: /Notes/ })).toBeVisible();

    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }));

    expect(
      await within(canvas.getByRole('link', { name: /Recorder/ })).findByText(
        'Setup incomplete',
      ),
    ).toBeVisible();
    expect(
      canvas.queryByText(STATUS_LOAD_ERROR_MESSAGE),
    ).not.toBeInTheDocument();
  },
};

export const ShowsOperationInProgressOverOtherStatuses: Story = {
  beforeEach: () => {
    seedInstalledTabStory();
    mockLifecycleJobs();
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    const acmeRow = await canvas.findByRole('link', { name: /Acme Sync/ });

    expect(await within(acmeRow).findByText(/Upgrading/)).toHaveTextContent(
      'Upgrading (42%)',
    );
    expect(acmeRow).not.toHaveTextContent('Update');
    expect(within(acmeRow).getByText('NPM')).not.toBeVisible();

    const slackRow = await canvas.findByRole('link', { name: /Slack/ });

    expect(within(slackRow).getByText('Installing')).toBeVisible();
    expect(slackRow).toHaveAttribute(
      'href',
      expect.stringContaining(
        '/applications/available/slack-universal-identifier',
      ),
    );
  },
};
