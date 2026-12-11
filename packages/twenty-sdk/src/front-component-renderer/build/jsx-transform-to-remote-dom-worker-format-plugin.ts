import type * as esbuild from 'esbuild';
import { readFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { APPROVAL_CARD_PAGER_PROVIDER_IMPORT_SPECIFIER } from 'twenty-shared/front-component-build';

import { unwrapDefineFrontComponentToDirectExport } from './utils/unwrap-define-front-component-to-direct-export';

export const jsxTransformToRemoteDomWorkerFormatPlugin: esbuild.Plugin = {
  name: 'jsx-transform-to-remote-dom-worker-format-plugin',
  setup: (esbuildBuild) => {
    esbuildBuild.onLoad(
      { filter: /\.tsx$/ },
      async ({ path }): Promise<esbuild.OnLoadResult> => {
        try {
          const frontComponentSourceCode = await readFile(path, 'utf8');
          const approvalCardPagerProviderResolution =
            await esbuildBuild.resolve(
              APPROVAL_CARD_PAGER_PROVIDER_IMPORT_SPECIFIER,
              { kind: 'import-statement', resolveDir: dirname(path) },
            );

          const transformedContents = unwrapDefineFrontComponentToDirectExport(
            frontComponentSourceCode,
            {
              shouldProvideApprovalCardPager:
                approvalCardPagerProviderResolution.errors.length === 0,
            },
          );

          return { contents: transformedContents, loader: 'tsx' };
        } catch (transformError) {
          return {
            errors: [
              {
                text: `Failed to transform front component: ${transformError instanceof Error ? transformError.message : String(transformError)}`,
                location: { file: path },
              },
            ],
          };
        }
      },
    );
  },
};
