import { describe, expect, it } from 'vitest';

import { resolveApplicationIdentifierSource } from '@/app/pull/resolve-application-identifier-source';

const APPLICATION_UNIVERSAL_IDENTIFIER = 'c6d53553-10ec-4f7a-b49c-f8fd8e19351c';
const SHARED_PATH = 'src/constants/universal-identifiers.ts';

const resolveForNewProject = (content: string) =>
  resolveApplicationIdentifierSource({
    appPath: '/unused',
    applicationUniversalIdentifier: APPLICATION_UNIVERSAL_IDENTIFIER,
    scannedFiles: [],
    exportedFiles: [{ folder: 'source', path: SHARED_PATH, content }],
  });

describe('resolveApplicationIdentifierSource', () => {
  it('should reuse a constant restored with the exported sources instead of writing over it', async () => {
    expect(
      await resolveForNewProject(
        `export const APPLICATION_UNIVERSAL_IDENTIFIER = '${APPLICATION_UNIVERSAL_IDENTIFIER}';`,
      ),
    ).toEqual({ source: { kind: 'constant', relativePath: SHARED_PATH } });
  });

  it.each([
    [
      'imports another file',
      `import './setup';\nexport const APPLICATION_UNIVERSAL_IDENTIFIER = '${APPLICATION_UNIVERSAL_IDENTIFIER}';`,
    ],
    [
      'holds another identifier',
      "export const APPLICATION_UNIVERSAL_IDENTIFIER = 'ee01aba1-2ac0-4ff6-8d15-da6882186d24';",
    ],
  ])(
    'should write its own constant next to an exported file that %s',
    async (_reason, content) => {
      const { source, constantWrite } = await resolveForNewProject(content);

      expect(source).toEqual({
        kind: 'constant',
        relativePath: 'src/constants/application-universal-identifier.ts',
      });
      expect(constantWrite?.relativePath).toBe(source?.relativePath);
    },
  );
});
