import { createHash } from 'node:crypto';
import path from 'node:path';

import { isDefined } from '../src/utilities/utils/isDefined';
import { CLASS_SEPARATOR, getPrimitiveClassPrefix } from './primitiveClassName';

export const getStorybookClassName = ({
  localName,
  relativePath,
}: {
  localName: string;
  relativePath: string;
}) => {
  const file = relativePath.split(path.sep).join('/');
  const primitive = file.match(/^primitives\/[^/]+\/([A-Z]\w*)\//)?.[1];
  const prefix =
    isDefined(primitive) && !file.includes('/__stories__/')
      ? getPrimitiveClassPrefix(primitive)
      : `story${CLASS_SEPARATOR}`;

  const hash = createHash('sha256').update(file).digest('hex').slice(0, 8);

  return `${prefix}${hash}_${localName}`;
};
