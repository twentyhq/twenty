import { buildLocalLambdaSandboxNodeFlags } from 'src/engine/core-modules/lambda-sandbox/utils/build-local-lambda-sandbox-node-flags.util';

describe('buildLocalLambdaSandboxNodeFlags', () => {
  it('should grant no network and no native addons, only its own directories', () => {
    const nodeFlags = buildLocalLambdaSandboxNodeFlags({
      executionDirectory: '/tmp/isolated/source',
      writableDirectory: '/tmp/isolated/source/tmp',
      maxOldSpaceSizeMb: 512,
    });

    expect(nodeFlags).toContain('--permission');
    expect(nodeFlags).not.toContain('--allow-net');
    expect(nodeFlags).not.toContain('--allow-addons');
    expect(nodeFlags).not.toContain('--allow-child-process');
    expect(nodeFlags).not.toContain('--allow-worker');
    expect(
      nodeFlags.filter((nodeFlag) => nodeFlag.startsWith('--allow-fs')),
    ).toEqual([
      '--allow-fs-read=/tmp/isolated/source',
      '--allow-fs-write=/tmp/isolated/source/tmp',
    ]);
  });
});
