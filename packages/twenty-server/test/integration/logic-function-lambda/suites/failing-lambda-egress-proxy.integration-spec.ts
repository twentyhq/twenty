import {
  type LambdaEgressProxy,
  setupLambdaEgressProxy,
} from 'test/integration/logic-function-lambda/utils/setup-lambda-egress-proxy.util';
import {
  type EachTestingContext,
  eachTestingContextFilter,
} from 'twenty-shared/testing';

import { LogicFunctionExecutionStatus } from 'src/engine/metadata-modules/logic-function/dtos/logic-function-execution-result.dto';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

const SETUP_TIMEOUT_MS = 900_000;
const TEST_TIMEOUT_MS = 300_000;

const NOT_REACHED = expect.not.stringMatching(/^status/);

type RefusedHostTestContext = {
  declaredHosts: string[];
  requestedHost: string;
  expectedReason: string;
};

const refusedHostTestCases: EachTestingContext<RefusedHostTestContext>[] = [
  {
    title: 'a host the app does not declare',
    context: {
      declaredHosts: ['twenty.com'],
      requestedHost: 'example.com',
      expectedReason: 'host-not-allowed',
    },
  },
  {
    title: 'the apex of a wildcard declaration',
    context: {
      declaredHosts: ['*.twenty.com'],
      requestedHost: 'twenty.com',
      expectedReason: 'host-not-allowed',
    },
  },
  {
    title: 'a declared host that resolves to loopback',
    context: {
      declaredHosts: ['127.0.0.1.sslip.io'],
      requestedHost: '127.0.0.1.sslip.io',
      expectedReason: 'address-not-allowed',
    },
  },
  {
    title: 'a declared host that resolves to a private network',
    context: {
      declaredHosts: ['10.0.0.1.sslip.io'],
      requestedHost: '10.0.0.1.sslip.io',
      expectedReason: 'address-not-allowed',
    },
  },
  {
    title: 'a declared host that resolves to the cloud metadata address',
    context: {
      declaredHosts: ['169.254.169.254.sslip.io'],
      requestedHost: '169.254.169.254.sslip.io',
      expectedReason: 'address-not-allowed',
    },
  },
  {
    title: 'a declared host that does not resolve',
    context: {
      declaredHosts: ['unresolvable.invalid'],
      requestedHost: 'unresolvable.invalid',
      expectedReason: 'dns-failure',
    },
  },
];

describe('Logic functions on the Lambda driver are refused by the egress proxy', () => {
  let lambdaEgressProxy: LambdaEgressProxy;

  beforeAll(async () => {
    lambdaEgressProxy = await setupLambdaEgressProxy();
  }, SETUP_TIMEOUT_MS);

  afterAll(async () => {
    await lambdaEgressProxy?.teardown();
  }, TEST_TIMEOUT_MS);

  it.each(eachTestingContextFilter(refusedHostTestCases))(
    'refuses $title, and logs it with the run',
    async ({ context: { declaredHosts, requestedHost, expectedReason } }) => {
      await lambdaEgressProxy.setDeclaredHosts(declaredHosts);

      const { result, readRunLogEvents } =
        await lambdaEgressProxy.runOutboundRequests([
          { url: `https://${requestedHost}/`, client: 'fetch' },
          { url: `https://${requestedHost}/`, client: 'self-made-agent' },
        ]);

      expect(result.status).toBe(LogicFunctionExecutionStatus.SUCCESS);
      expect(result.data).toEqual({ outcomes: [NOT_REACHED, NOT_REACHED] });
      expect(
        await readRunLogEvents((logEvents) => logEvents.length >= 2),
      ).toEqual(
        Array(2).fill(
          expect.objectContaining({
            event: 'refused',
            reason: expectedReason,
            target: `${requestedHost}:443`,
            workspaceId: SEED_APPLE_WORKSPACE_ID,
            logicFunctionId: lambdaEgressProxy.logicFunctionId,
          }),
        ),
      );
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'refuses plain HTTP to a declared host that resolves to a private network, and logs it with the run',
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(['10.0.0.1.sslip.io']);

      const { result, readRunLogEvents } =
        await lambdaEgressProxy.runOutboundRequests([
          { url: 'http://10.0.0.1.sslip.io/', client: 'fetch' },
          { url: 'http://10.0.0.1.sslip.io/', client: 'self-made-agent' },
        ]);

      expect(result.data).toEqual({ outcomes: ['status 403', 'status 403'] });
      expect(
        await readRunLogEvents((logEvents) => logEvents.length >= 2),
      ).toEqual(
        Array(2).fill(
          expect.objectContaining({
            event: 'refused',
            reason: 'address-not-allowed',
            target: '10.0.0.1.sslip.io:80',
            workspaceId: SEED_APPLE_WORKSPACE_ID,
            logicFunctionId: lambdaEgressProxy.logicFunctionId,
          }),
        ),
      );
    },
    TEST_TIMEOUT_MS,
  );

  it(
    'reports the refusal of an uncaught fetch in the run error',
    async () => {
      await lambdaEgressProxy.setDeclaredHosts(['twenty.com']);

      const { result } = await lambdaEgressProxy.runOutboundRequests([
        { url: 'https://example.com/', client: 'uncaught-fetch' },
      ]);

      expect(result.status).toBe(LogicFunctionExecutionStatus.ERROR);
      expect({
        errorType: result.error?.errorType,
        errorMessage: result.error?.errorMessage,
      }).toMatchSnapshot();
    },
    TEST_TIMEOUT_MS,
  );
});
