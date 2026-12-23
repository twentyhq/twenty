import { type Meta, type StoryObj } from '@storybook/react-vite';
import { HttpResponse, graphql, http } from 'msw';
import { expect, within } from 'storybook/test';
import { getImageAbsoluteURI } from 'twenty-shared/utils';
import { REACT_APP_SERVER_BASE_URL } from '~/config';
import { SettingsLogicFunctionDetail } from '~/pages/settings/logic-functions/SettingsLogicFunctionDetail';
import { ARGOS_CAPTURE_DISABLED } from '~/testing/constants/ArgosCaptureDisabled';
import {
  PageDecorator,
  type PageDecoratorArgs,
} from '~/testing/decorators/PageDecorator';
import { graphqlMocks } from '~/testing/graphqlMocks';
import { mockedClientConfig } from '~/testing/mock-data/config';

const SOURCE_CODE_FULL_PATH =
  'logic-function/20202020-1c25-4d02-bf25-6aeccf7ea419/adb4bd21-7670-4c81-9f74-1fc196fe87ea/source.ts';

const APPLICATION_ID = '20202020-64aa-4b6f-b003-9c74b97cee20';
const LOGIC_FUNCTION_ID = 'adb4bd21-7670-4c81-9f74-1fc196fe87ea';
const APPLICATION_REGISTRATION_ID = 'b31aeef5-24c6-46d2-97bc-88eceb6a24d5';
const LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER =
  'f0963829-6937-4777-aa8b-9e7e78e591f8';
const CONFIGURED_SERVER_URL = 'https://api.twenty.example';

const meta: Meta<PageDecoratorArgs> = {
  title: 'Pages/Settings/LogicFunctions/SettingsLogicFunctionDetail',
  component: SettingsLogicFunctionDetail,
  decorators: [PageDecorator],
  args: {
    routePath:
      '/settings/applications/:applicationId/logicFunctions/:logicFunctionId',
    routeParams: {
      ':applicationId': APPLICATION_ID,
      ':logicFunctionId': LOGIC_FUNCTION_ID,
    },
  },
  parameters: {
    argos: ARGOS_CAPTURE_DISABLED,
    msw: {
      handlers: [
        ...graphqlMocks.handlers,
        graphql.query('GetOneLogicFunction', () => {
          return HttpResponse.json({
            data: {
              logicFunction: {
                __typename: 'LogicFunction',
                id: LOGIC_FUNCTION_ID,
                applicationId: APPLICATION_ID,
                name: 'Logic Function Name',
                description: '',
                runtime: 'nodejs26.x',
                updatedAt: '2024-02-24T10:23:10.673Z',
                createdAt: '2024-02-24T10:23:10.673Z',
              },
            },
          });
        }),
        http.get(
          getImageAbsoluteURI({
            imageUrl: SOURCE_CODE_FULL_PATH,
            baseUrl: REACT_APP_SERVER_BASE_URL,
          }) || '',
          () => {
            return HttpResponse.text('export const handler = () => {}');
          },
        ),
      ],
    },
  },
};
export default meta;

export type Story = StoryObj<typeof SettingsLogicFunctionDetail>;

export const Default: Story = {
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByText('Name and describe your function', undefined, {
      timeout: 3000,
    });
  },
};

export const ServerRouteOnConfiguredServerUrl: Story = {
  args: { routeHash: '#triggers' },
  parameters: {
    msw: {
      handlers: [
        http.get(`${REACT_APP_SERVER_BASE_URL}/client-config`, () =>
          HttpResponse.json({
            ...mockedClientConfig,
            serverUrl: CONFIGURED_SERVER_URL,
          }),
        ),
        graphql.query('FindOneLogicFunction', () =>
          HttpResponse.json({
            data: {
              findOneLogicFunction: {
                __typename: 'LogicFunction',
                id: LOGIC_FUNCTION_ID,
                name: 'webhook-resolver',
                description: '',
                runtime: 'nodejs26.x',
                timeoutSeconds: 300,
                executionMode: 'PREBUILT',
                sourceHandlerPath: 'src/webhook-resolver.ts',
                handlerName: 'handler',
                cronTriggerSettings: null,
                databaseEventTriggerSettings: null,
                httpRouteTriggerSettings: null,
                serverRouteTriggerSettings: {},
                toolTriggerSettings: null,
                workflowActionTriggerSettings: null,
                applicationId: APPLICATION_ID,
                universalIdentifier: LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER,
                canRunOnDemand: false,
                createdAt: '2024-02-24T10:23:10.673Z',
                updatedAt: '2024-02-24T10:23:10.673Z',
              },
            },
          }),
        ),
        graphql.query('GetLogicFunctionSourceCode', () =>
          HttpResponse.json({ data: { getLogicFunctionSourceCode: '' } }),
        ),
        graphql.query('FindOneApplication', () =>
          HttpResponse.json({
            data: {
              findOneApplication: {
                __typename: 'Application',
                id: APPLICATION_ID,
                name: 'Messenger',
                description: '',
                logoUrl: null,
                version: '1.0.0',
                universalIdentifier: APPLICATION_ID,
                applicationRegistrationId: APPLICATION_REGISTRATION_ID,
                applicationRegistration: null,
                canBeUninstalled: true,
                functionsBaseUrl: null,
                primaryPublicDomainId: null,
                createdAt: '2024-02-24T10:23:10.673Z',
                isUninstallBlockedByOtherWorkspaceInstallations: false,
                autoUpgrade: false,
                requestedRoleId: null,
                settingsCustomTabFrontComponentId: null,
                healthCheckLogicFunctionId: null,
                availablePackages: {},
                requestedIframeMediaPermissions: [],
                grantedIframeMediaPermissions: [],
                pendingPermissions: null,
                applicationVariables: [],
                agents: [],
                frontComponents: [],
                commandMenuItems: [],
                settingsMenuItems: [],
                objects: [],
                logicFunctions: [],
              },
            },
          }),
        ),
        ...graphqlMocks.handlers,
      ],
    },
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);

    expect(
      await canvas.findByDisplayValue(
        `${CONFIGURED_SERVER_URL}/webhooks/server/${APPLICATION_REGISTRATION_ID}/${LOGIC_FUNCTION_UNIVERSAL_IDENTIFIER}`,
        undefined,
        { timeout: 3000 },
      ),
    ).toBeVisible();
  },
};
