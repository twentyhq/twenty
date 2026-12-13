import { createHash } from 'node:crypto';
import path from 'node:path';

// Keep the owning primitive visible to Storybook without exposing file paths.
export const getStorybookClassName = (
  localName: string,
  relativePath: string,
) => {
  const file = relativePath.split(path.sep).join('/');
  const primitive = file.match(/^primitives\/[^/]+\/([A-Z]\w*)\//)?.[1];
  const prefix =
    primitive && !file.includes('/__stories__/')
      ? `primitive_${primitive}`
      : 'story';

  const hash = createHash('sha256').update(file).digest('hex').slice(0, 8);

  return `${prefix}__${hash}_${localName}`;
};
