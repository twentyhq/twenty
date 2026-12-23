import { appendFile, copyFile, realpath, writeFile } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

import { build, type Plugin } from 'esbuild';

import { buildDefaultApiUrlExpression } from './build-default-api-url-expression';
import { buildClientWrapperSource } from './client-wrapper';
import { type CoreClientContent } from './core-client-content.type';
import { emptyDir, ensureDir, move, remove } from './fs-utils';
import { generate } from './genql';
import twentyClientTemplateSource from './twenty-client-template.ts?raw';

const COMMON_SCALAR_TYPES = {
  DateTime: 'string',
  JSON: 'unknown',
  UUID: 'string',
};

export const GENERATED_CORE_DIR = 'core/generated';

// Generates the core API client from a GraphQL schema string.
export const generateCoreClientFromSchema = async ({
  schema,
  outputPath,
  clientWrapperTemplateSource,
  content = 'full',
}: {
  schema: string;
  outputPath: string;
  clientWrapperTemplateSource?: string;
  content?: CoreClientContent;
}): Promise<void> => {
  const templateSource =
    clientWrapperTemplateSource ?? twentyClientTemplateSource;
  const tempPath = `${outputPath}.tmp`;

  await ensureDir(tempPath);
  await emptyDir(tempPath);

  try {
    await generate({
      schema,
      output: tempPath,
      scalarTypes: COMMON_SCALAR_TYPES,
      // The server lists fields and types in no fixed order.
      sortProperties: true,
      content,
    });

    const clientContent = buildClientWrapperSource(templateSource, {
      apiClientName: 'CoreApiClient',
      defaultUrl: buildDefaultApiUrlExpression('/graphql'),
      includeUploadFile: true,
    });

    await appendFile(join(tempPath, 'index.ts'), clientContent);

    await remove(outputPath);
    await move(tempPath, outputPath);

    if (content !== 'types') {
      await compileGeneratedClient(outputPath);
    }
  } catch (error) {
    await remove(tempPath);
    throw error;
  }
};

// Generates the core client and replaces the pre-built stub inside
// an installed twenty-client-sdk package (dist/core.mjs and dist/core.cjs).
export const replaceCoreClient = async ({
  packageRoot,
  schema,
  content = 'full',
}: {
  packageRoot: string;
  schema: string;
  content?: CoreClientContent;
}): Promise<void> => {
  const generatedPath = join(packageRoot, 'dist', GENERATED_CORE_DIR);

  await generateCoreClientFromSchema({
    schema,
    outputPath: generatedPath,
    content,
  });

  if (content === 'types') {
    return;
  }

  await copyFile(
    join(generatedPath, 'index.mjs'),
    join(packageRoot, 'dist', 'core.mjs'),
  );
  await copyFile(
    join(generatedPath, 'index.cjs'),
    join(packageRoot, 'dist', 'core.cjs'),
  );

  if (content === 'runtime') {
    await remove(generatedPath);
  }
};

const isInsideDirectory = (directory: string, filePath: string): boolean => {
  const relativePath = relative(directory, filePath);

  return (
    relativePath !== '' &&
    relativePath !== '..' &&
    !relativePath.startsWith(`..${sep}`) &&
    !isAbsolute(relativePath)
  );
};

const REFUSED_IMPORT = {
  errors: [
    {
      text: 'The generated client may only import files from its own directory',
    },
  ],
};

const confineToDirectory = (directoryRealPath: string): Plugin => ({
  name: 'confine-to-generated-directory',
  setup: (pluginBuild) => {
    let hasRefusedFile = false;

    pluginBuild.onResolve(
      { filter: /.*/ },
      async ({ kind, path, resolveDir }) => {
        if (kind === 'entry-point') {
          return undefined;
        }

        const isRelativeImportInsideDirectory =
          (path.startsWith('./') || path.startsWith('../')) &&
          resolveDir !== '' &&
          isInsideDirectory(
            directoryRealPath,
            resolve(await realpath(resolveDir), path),
          );

        return isRelativeImportInsideDirectory ? undefined : REFUSED_IMPORT;
      },
    );

    pluginBuild.onLoad({ filter: /.*/ }, async ({ namespace, path }) => {
      if (
        namespace === 'file' &&
        isInsideDirectory(directoryRealPath, await realpath(path))
      ) {
        return undefined;
      }

      if (hasRefusedFile) {
        return { contents: '', loader: 'empty' };
      }

      hasRefusedFile = true;

      return REFUSED_IMPORT;
    });
  },
});

const compileGeneratedClient = async (generatedDir: string): Promise<void> => {
  const generatedDirRealPath = await realpath(generatedDir);
  const entryPoint = join(generatedDirRealPath, 'index.ts');
  const outfile = join(generatedDirRealPath, 'index.mjs');
  const plugins = [confineToDirectory(generatedDirRealPath)];
  // esbuild writes source paths relative to it into the bundle, whose hash is compared across builds.
  const absWorkingDir = generatedDirRealPath;

  await build({
    entryPoints: [entryPoint],
    outfile,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node18',
    sourcemap: false,
    minify: false,
    plugins,
    absWorkingDir,
  });

  await build({
    entryPoints: [entryPoint],
    outfile: join(generatedDirRealPath, 'index.cjs'),
    bundle: true,
    format: 'cjs',
    platform: 'node',
    target: 'node18',
    sourcemap: false,
    minify: false,
    plugins,
    absWorkingDir,
  });

  await writeFile(
    join(generatedDirRealPath, 'package.json'),
    JSON.stringify(
      { type: 'module', main: 'index.mjs', module: 'index.mjs' },
      null,
      2,
    ),
  );
};
