// Unlike logic functions, no --allow-addons or --allow-net: native addons bypass the permission model
export const buildLocalLambdaSandboxNodeFlags = ({
  executionDirectory,
  writableDirectory,
  maxOldSpaceSizeMb,
}: {
  executionDirectory: string;
  writableDirectory: string;
  maxOldSpaceSizeMb: number;
}): string[] => [
  '--permission',
  '--disable-warning=SecurityWarning',
  `--max-old-space-size=${maxOldSpaceSizeMb}`,
  `--allow-fs-read=${executionDirectory}`,
  `--allow-fs-write=${writableDirectory}`,
];
