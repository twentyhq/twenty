import { NETWORK_PROBE_SANDBOX_FUNCTION } from 'test/integration/lambda-sandbox/constants/network-probe-sandbox-function.constant';
import { createLambdaSandboxService } from 'test/integration/lambda-sandbox/utils/create-lambda-sandbox-service.util';
import { type MarkerServer } from 'test/integration/types/marker-server.type';
import { startMarkerServer } from 'test/integration/utils/start-marker-server.util';

import { LambdaSandboxExceptionCode } from 'src/engine/core-modules/lambda-sandbox/exceptions/lambda-sandbox.exception';
import { type LambdaSandboxService } from 'src/engine/core-modules/lambda-sandbox/services/lambda-sandbox.service';
import { SEED_APPLE_WORKSPACE_ID } from 'src/engine/workspace-manager/dev-seeder/core/constants/seeder-workspaces.constant';

describe('Lambda sandbox on the local driver', () => {
  let lambdaSandboxService: LambdaSandboxService;
  let markerServer: MarkerServer;

  beforeAll(async () => {
    lambdaSandboxService = await createLambdaSandboxService();
    markerServer = await startMarkerServer();
  });

  afterAll(async () => {
    await markerServer?.close();
  });

  it('runs the handler in a child process without network access', async () => {
    const markerUrl = markerServer.markerUrl('local-deny-all');

    const result = await lambdaSandboxService.invoke({
      sandboxFunction: NETWORK_PROBE_SANDBOX_FUNCTION,
      workspaceId: SEED_APPLE_WORKSPACE_ID,
      payload: { message: 'hello', urlToFetch: markerUrl },
      egress: { type: 'denyAll' },
    });

    expect(result).toEqual({ message: 'hello', networkOutcome: 'blocked' });
    expect(markerServer.hasMarker(markerUrl)).toBe(false);
  });

  it('refuses an allowlist it cannot enforce', async () => {
    await expect(
      lambdaSandboxService.invoke({
        sandboxFunction: NETWORK_PROBE_SANDBOX_FUNCTION,
        workspaceId: SEED_APPLE_WORKSPACE_ID,
        payload: {
          message: 'hello',
          urlToFetch: markerServer.markerUrl('local-allowlist'),
        },
        egress: { type: 'allowlist', allowedOutboundHosts: ['127.0.0.1'] },
      }),
    ).rejects.toMatchObject({
      code: LambdaSandboxExceptionCode.EGRESS_NOT_ENFORCEABLE,
    });
  });
});
