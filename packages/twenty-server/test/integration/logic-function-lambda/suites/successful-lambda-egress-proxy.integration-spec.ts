import {
  type LambdaEgressProxy,
  setupLambdaEgressProxy,
} from 'test/integration/logic-function-lambda/utils/setup-lambda-egress-proxy.util';
import { mockConfigVariables } from 'test/integration/utils/mock-config-variables.util';

import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SETUP_TIMEOUT_MS = 900_000;
const TEST_TIMEOUT_MS = 300_000;

const REACHED = expect.stringMatching(/^status \d+$/);
const NOT_REACHED = expect.not.stringMatching(/^status/);

describe('Logic functions on the Lambda driver go out through the egress proxy', () => {
  let lambdaEgressProxy: LambdaEgressProxy;

  beforeAll(async () => {
    lambdaEgressProxy = await setupLambdaEgressProxy();
  }, SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await lambdaEgressProxy?.teardown();
  }, TEST_TIMEOUT_MS);

  it(
    'sends fetch, the default agent and a self-made agent to a declared host through the proxy, logged with the run, without exposing its token to the code',
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(['twenty.com']);

      const { result, readRunLogEvents } =
        await lambdaEgressProxy.runOutboundRequests(
          [
            { url: 'https://twenty.com/', client: 'fetch' },
            { url: 'https://twenty.com/', client: 'default-agent' },
            { url: 'https://twenty.com/', client: 'self-made-agent' },
          ],
          { isEgressProxyEnvReported: true },
        );

      expect(result.status).toBe(LogicFunctionExecutionStatus.SUCCESS);
      expect(result.data).toEqual({
        outcomes: [REACHED, REACHED, REACHED],
        isEgressProxyUrlInEnv: false,
      });

      const openedLogEvents = (
        await readRunLogEvents(
          (logEvents) =>
            logEvents.filter(({ event }) => event === 'opened').length >= 3,
        )
      ).filter(({ event }) => event === 'opened');

      expect(openedLogEvents).toEqual(
        Array(3).fill(
          expect.objectContaining({
            host: 'twenty.com',
            workspaceId: SEED_APPLE_WORKSPACE_ID,
            logicFunctionId: lambdaEgressProxy.logicFunctionId,
          }),
        ),
      );
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'sends plain HTTP from fetch, the default agent and a self-made agent to a declared host through the proxy, logged with the run',
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(['twenty.com']);

      const { result, readRunLogEvents } =
        await lambdaEgressProxy.runOutboundRequests([
          { url: 'http://twenty.com/', client: 'fetch' },
          { url: 'http://twenty.com/', client: 'default-agent' },
          { url: 'http://twenty.com/', client: 'self-made-agent' },
        ]);

      expect(result.data).toEqual({ outcomes: [REACHED, REACHED, REACHED] });

      const forwardedLogEvents = (
        await readRunLogEvents(
          (logEvents) =>
            logEvents.filter(({ event }) => event === 'forwarded').length >= 3,
        )
      ).filter(({ event }) => event === 'forwarded');

      expect(forwardedLogEvents).toEqual(
        Array(3).fill(
          expect.objectContaining({
            host: 'twenty.com',
            port: 80,
            method: 'GET',
            workspaceId: SEED_APPLE_WORKSPACE_ID,
            logicFunctionId: lambdaEgressProxy.logicFunctionId,
          }),
        ),
      );
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "sends fetch, the default agent and a self-made agent to Twenty's internal API through the proxy over plain HTTP, logged with the run",
    async () => {
      const { internalServerUrl } = lambdaEgressProxy;

      await lambdaEgressProxy.setDeclaredHosts(['twenty.com']);
      mockConfigVariables({ SERVER_INTERNAL_URL: internalServerUrl });

      try {
        const { result, readRunLogEvents } =
          await lambdaEgressProxy.runOutboundRequests([
            { url: `${internalServerUrl}/healthz`, client: 'fetch' },
            { url: `${internalServerUrl}/healthz`, client: 'default-agent' },
            { url: `${internalServerUrl}/healthz`, client: 'self-made-agent' },
          ]);

        expect(result.data).toEqual({
          outcomes: ['status 200', 'status 200', 'status 200'],
        });

        const forwardedLogEvents = (
          await readRunLogEvents(
            (logEvents) =>
              logEvents.filter(({ event }) => event === 'forwarded').length >=
              3,
          )
        ).filter(({ event }) => event === 'forwarded');

        expect(forwardedLogEvents).toEqual(
          Array(3).fill(
            expect.objectContaining({
              host: new URL(internalServerUrl).hostname,
              method: 'GET',
              statusCode: 200,
              workspaceId: SEED_APPLE_WORKSPACE_ID,
              logicFunctionId: lambdaEgressProxy.logicFunctionId,
            }),
          ),
        );
      } finally {
        jest.restoreAllMocks();
      }
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'reaches a subdomain of a wildcard declaration',
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(['*.twenty.com']);

      const { result, readRunLogEvents } =
        await lambdaEgressProxy.runOutboundRequests([
          { url: 'https://www.twenty.com/', client: 'default-agent' },
        ]);

      expect(result.data).toEqual({ outcomes: [REACHED] });
      expect(
        await readRunLogEvents((logEvents) => logEvents.length > 0),
      ).toContainEqual(
        expect.objectContaining({ event: 'opened', host: 'www.twenty.com' }),
      );
    },
    TEST_TIMEOUT_MS,
  );

  it(
    "applies the app's new host list on the next run, without redeploying the function",
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(['twenty.com']);

      const firstRun = await lambdaEgressProxy.runOutboundRequests([
        { url: 'https://example.com/', client: 'fetch' },
      ]);

      expect(firstRun.result.data).toEqual({ outcomes: [NOT_REACHED] });

      await lambdaEgressProxy.setDeclaredHosts(['example.com']);

      const secondRun = await lambdaEgressProxy.runOutboundRequests([
        { url: 'https://example.com/', client: 'fetch' },
        { url: 'https://twenty.com/', client: 'fetch' },
      ]);

      expect(secondRun.result.data).toEqual({
        outcomes: [REACHED, NOT_REACHED],
      });
      expect(
        await secondRun.readRunLogEvents((logEvents) => logEvents.length >= 2),
      ).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ event: 'opened', host: 'example.com' }),
          expect.objectContaining({
            event: 'refused',
            reason: 'host-not-allowed',
            target: 'twenty.com:443',
          }),
        ]),
      );
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'closes a kept-alive tunnel when its run ends, so the next run opens its own with its own token',
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(['twenty.com']);

      const firstRun = await lambdaEgressProxy.runOutboundRequests([
        { url: 'https://twenty.com/', client: 'kept-alive-agent' },
      ]);

      expect(firstRun.result.data).toEqual({ outcomes: [REACHED] });
      expect(
        (
          await firstRun.readRunLogEvents((logEvents) =>
            logEvents.some(({ event }) => event === 'closed'),
          )
        ).map(({ event }) => event),
      ).toEqual(['opened', 'closed']);

      const secondRun = await lambdaEgressProxy.runOutboundRequests([
        { url: 'https://twenty.com/', client: 'kept-alive-agent' },
      ]);

      expect(secondRun.result.data).toEqual({ outcomes: [REACHED] });
      expect(
        (
          await secondRun.readRunLogEvents((logEvents) =>
            logEvents.some(({ event }) => event === 'opened'),
          )
        ).filter(({ event }) => event === 'opened'),
      ).toHaveLength(1);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'leaves functions of apps that declare no hosts out of the proxy',
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(null);

      const { result, readRunLogEvents } =
        await lambdaEgressProxy.runOutboundRequests([
          { url: 'https://twenty.com/', client: 'fetch' },
          { url: 'https://example.com/', client: 'self-made-agent' },
        ]);

      expect(result.data).toEqual({ outcomes: [REACHED, REACHED] });
      expect(await readRunLogEvents(() => false)).toEqual([]);
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'keeps runs out of the proxy while the flag is off, with the in-process guard still checking hosts',
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(['twenty.com']);
      await lambdaEgressProxy.setEgressProxyFlag(false);

      try {
        const { result, readRunLogEvents } =
          await lambdaEgressProxy.runOutboundRequests([
            { url: 'https://twenty.com/', client: 'fetch' },
            { url: 'https://example.com/', client: 'fetch' },
          ]);

        expect(result.data).toEqual({ outcomes: [REACHED, NOT_REACHED] });
        expect(await readRunLogEvents(() => false)).toEqual([]);
      } finally {
        await lambdaEgressProxy.setEgressProxyFlag(true);
      }
    },
    TEST_TIMEOUT_MS,
  );
});
