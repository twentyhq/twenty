import * as fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

import { getEmojisFromEmojibaseData } from '../src/glyph/internal/getEmojisFromEmojibaseData';

const EMOJIS_PATH = path.resolve(
  'packages/twenty-shared/src/glyph/constants/Emojis.ts',
);

const requireFromTwentyShared = createRequire(
  path.resolve('packages/twenty-shared/package.json'),
);

const { version: emojibaseDataVersion }: { version: string } =
  requireFromTwentyShared('emojibase-data/package.json');
const emojis = getEmojisFromEmojibaseData(
  requireFromTwentyShared('emojibase-data/en/data.json'),
);

fs.writeFileSync(
  EMOJIS_PATH,
  [
    `// Generated from emojibase-data ${emojibaseDataVersion} by \`npx nx generateEmojis twenty-shared\`. Do not edit by hand.`,
    'export const EMOJIS: readonly string[] = [',
    ...emojis.map((emoji) => `  '${emoji}',`),
    '];',
    '',
  ].join('\n'),
  'utf-8',
);
