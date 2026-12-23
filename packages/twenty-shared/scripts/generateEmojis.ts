import { createRequire } from 'module';
import path from 'path';

import { isDefined } from '../src/utils/validation/isDefined';
import { writeStringArrayConstantFile } from './utils/writeStringArrayConstantFile';

type EmojibaseEmoji = {
  emoji: string;
  group?: number;
  skins?: { emoji: string }[];
};

const EMOJIS_PATH = path.resolve(
  'packages/twenty-shared/src/glyph/constants/Emojis.ts',
);

const requireFromTwentyFront = createRequire(
  path.resolve('packages/twenty-front/package.json'),
);

const { version: emojibaseDataVersion }: { version: string } =
  requireFromTwentyFront('emojibase-data/package.json');
const emojibaseEmojis: EmojibaseEmoji[] = requireFromTwentyFront(
  'emojibase-data/en/data.json',
);

// emojibase lists the 26 regional indicator letters without a group: they are flag halves, not emojis.
const emojis = emojibaseEmojis
  .filter(({ group }) => isDefined(group))
  .flatMap(({ emoji, skins = [] }) => [
    emoji,
    ...skins.map((skin) => skin.emoji),
  ]);

writeStringArrayConstantFile({
  filePath: EMOJIS_PATH,
  constantName: 'EMOJIS',
  values: emojis,
  generatedByNotice: `Generated from emojibase-data ${emojibaseDataVersion} by \`npx nx generateEmojis twenty-shared\`.`,
});
