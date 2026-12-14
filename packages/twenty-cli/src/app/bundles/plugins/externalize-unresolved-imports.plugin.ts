import type * as esbuild from 'esbuild';
import { isNonEmptyArray } from 'twenty-shared/utils';

// The source copy leaves out files it cannot restore (outside the app, dot
// folders, other extensions), so an import of one stays external like a package.
export const createExternalizeUnresolvedImportsPlugin = (): esbuild.Plugin => ({
  name: 'externalize-unresolved-imports',
  setup(build) {
    build.onResolve({ filter: /.*/ }, async (args) => {
      if (args.kind === 'entry-point' || args.pluginData?.skipExternalize) {
        return undefined;
      }

      const { errors } = await build.resolve(args.path, {
        kind: args.kind,
        importer: args.importer,
        resolveDir: args.resolveDir,
        pluginData: { skipExternalize: true },
      });

      return isNonEmptyArray(errors)
        ? { path: args.path, external: true }
        : undefined;
    });
  },
});
