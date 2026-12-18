// No --allow-addons: native addons bypass the permission model, and so does node:sqlite, which writes files anywhere
export const buildLambdaSandboxChildNodeFlags = ({
  readableDirectory,
  writableDirectory,
  allowNetwork,
  maxOldSpaceSizeMb,
}: {
  readableDirectory: string;
  writableDirectory: string;
  allowNetwork: boolean;
  maxOldSpaceSizeMb?: number;
}): string[] => {
  const nodeFlags = [
    '--permission',
    '--no-experimental-sqlite',
    '--disable-warning=SecurityWarning',
    '--disable-warning=ExperimentalWarning',
    `--allow-fs-read=${readableDirectory}`,
    `--allow-fs-write=${writableDirectory}`,
  ];

  if (allowNetwork) {
    nodeFlags.push('--allow-net');
  }

  if (maxOldSpaceSizeMb !== undefined) {
    nodeFlags.push(`--max-old-space-size=${maxOldSpaceSizeMb}`);
  }

  return nodeFlags;
};
