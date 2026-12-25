import { buildLambdaSandboxChildNodeFlags } from 'src/engine/core-modules/lambda-sandbox/utils/build-lambda-sandbox-child-node-flags.util';

describe('buildLambdaSandboxChildNodeFlags', () => {
  it('should grant only its own directories, no native addons and no sqlite', () => {
    const nodeFlags = buildLambdaSandboxChildNodeFlags({
      readableDirectory: '/var/task',
      writableDirectory: '/tmp/lambda-sandbox-1',
      shouldAllowNetwork: false,
    });

    expect(nodeFlags).toContain('--permission');
    expect(nodeFlags).toContain('--no-experimental-sqlite');
    expect(nodeFlags).not.toContain('--allow-net');
    expect(nodeFlags).not.toContain('--allow-addons');
    expect(nodeFlags).not.toContain('--allow-child-process');
    expect(nodeFlags).not.toContain('--allow-worker');
    expect(
      nodeFlags.filter((nodeFlag) => nodeFlag.startsWith('--allow-fs')),
    ).toEqual([
      '--allow-fs-read=/var/task',
      '--allow-fs-write=/tmp/lambda-sandbox-1',
    ]);
  });

  it('should grant the network only when asked', () => {
    expect(
      buildLambdaSandboxChildNodeFlags({
        readableDirectory: '/var/task',
        writableDirectory: '/tmp/lambda-sandbox-1',
        shouldAllowNetwork: true,
      }),
    ).toContain('--allow-net');
  });
});
