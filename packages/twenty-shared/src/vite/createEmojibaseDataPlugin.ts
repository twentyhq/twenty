import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { type Plugin } from 'vite';

const EMOJIBASE_DATA_FILE_NAMES = ['data.json', 'messages.json'];

// The emoji picker fetches Emojibase data at runtime; serving it ourselves
// keeps it working where its default CDN is unreachable
export const createEmojibaseDataPlugin = (): Plugin => {
  // The CJS build has no import.meta.url
  const requireFromThisModule = createRequire(
    typeof __filename === 'undefined' ? import.meta.url : __filename,
  );
  const emojibaseDataDirectory = path.dirname(
    requireFromThisModule.resolve('emojibase-data/en/data.json'),
  );

  return {
    name: 'emojibase-data',
    configureServer: (server) => {
      server.middlewares.use('/emojibase/en', (request, response, next) => {
        const fileName = (request.url ?? '').replace(/^\//, '');

        if (!EMOJIBASE_DATA_FILE_NAMES.includes(fileName)) {
          next();

          return;
        }

        response.setHeader('Content-Type', 'application/json');
        response.end(
          fs.readFileSync(path.join(emojibaseDataDirectory, fileName)),
        );
      });
    },
    generateBundle() {
      for (const fileName of EMOJIBASE_DATA_FILE_NAMES) {
        this.emitFile({
          type: 'asset',
          fileName: `emojibase/en/${fileName}`,
          source: fs.readFileSync(path.join(emojibaseDataDirectory, fileName)),
        });
      }
    },
  };
};
