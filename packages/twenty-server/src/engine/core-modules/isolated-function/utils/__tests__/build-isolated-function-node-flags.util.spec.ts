import { buildIsolatedFunctionNodeFlags } from 'src/engine/core-modules/isolated-function/utils/build-isolated-function-node-flags.util';

describe('buildIsolatedFunctionNodeFlags', () => {
  it('should grant no network and no native addons, only its own directories', () => {
    const nodeFlags = buildIsolatedFunctionNodeFlags({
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
