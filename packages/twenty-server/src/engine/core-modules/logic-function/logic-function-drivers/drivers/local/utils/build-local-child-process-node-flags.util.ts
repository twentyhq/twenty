export const buildLocalChildProcessNodeFlags = ({
  readableDirectories,
  writableDirectory,
  shouldAllowNetwork,
  maxOldSpaceSizeMb,
}: {
  readableDirectories: string[];
  writableDirectory: string;
  shouldAllowNetwork: boolean;
  maxOldSpaceSizeMb: number;
}): string[] => [
  '--permission',
  // Published apps ship prebuilt native addons (e.g. sharp); addons are not covered by the permission model.
  '--allow-addons',
  '--disable-warning=SecurityWarning',
  `--max-old-space-size=${maxOldSpaceSizeMb}`,
  ...(shouldAllowNetwork
    ? ['--allow-net', '--disable-warning=ExperimentalWarning']
    : []),
  ...readableDirectories.map(
    (readableDirectory) => `--allow-fs-read=${readableDirectory}`,
  ),
  `--allow-fs-write=${writableDirectory}`,
];
