import { CustomError } from 'twenty-shared/utils';
import { FRONT_COMPONENT_BUILDER_MAX_PAYLOAD_BYTES } from 'src/engine/metadata-modules/ai/ai-front-component/constants/front-component-builder-max-payload-bytes.constant';
import { validateFrontComponentTypesOrThrow } from 'src/engine/metadata-modules/ai/ai-front-component/utils/validate-front-component-types-or-throw.util';
import { installAndBuildFrontComponentSharedDependencies } from 'src/engine/metadata-modules/ai/ai-front-component/utils/install-and-build-front-component-shared-dependencies.util';
import { type FrontComponentBuilderRequest } from 'src/engine/metadata-modules/ai/ai-front-component/types/front-component-builder-request.type';
import { FrontComponentBuildException } from 'src/engine/metadata-modules/ai/ai-front-component/exceptions/front-component-build.exception';
import { buildFrontComponent } from 'src/engine/metadata-modules/ai/ai-front-component/utils/build-front-component.util';
import { frontComponentSharedDependenciesManifestSchema } from 'src/engine/metadata-modules/ai/ai-front-component/schemas/front-component-shared-dependencies-manifest.schema';

export const executeFrontComponentBuilderRequest = async ({
  input,
  yarnEngineDirectory,
}: {
  input: FrontComponentBuilderRequest;
  yarnEngineDirectory: string;
}) => {
  try {
    if (input.action === 'buildDependencies') {
      const dependencies =
        await installAndBuildFrontComponentSharedDependencies({
          packageJson: input.packageJson,
          yarnLock: input.yarnLock,
          yarnEngineDirectory,
          proxyUrl: input.egressProxyUrl,
        });
      const result = {
        success: true as const,
        builtCode: dependencies.source,
        typeReferences: dependencies.typeReferences,
        checksum: dependencies.checksum,
        exports: Object.fromEntries(dependencies.exportNamesBySpecifier),
      };
      const typeReferencesBudget = Math.max(
        0,
        FRONT_COMPONENT_BUILDER_MAX_PAYLOAD_BYTES -
          Buffer.byteLength(JSON.stringify({ ...result, typeReferences: '' })),
      );
      if (
        Buffer.byteLength(dependencies.typeReferences) > typeReferencesBudget
      ) {
        throw new FrontComponentBuildException({
          message: `Dependency type references exceed the remaining builder response budget (${typeReferencesBudget} bytes after the JavaScript bundle). Reduce the app dependencies.`,
          code: 'INVALID_INPUT',
        });
      }
      return checkResponseSizeOrThrow(result);
    }
    const manifest = frontComponentSharedDependenciesManifestSchema.parse(
      input.manifest,
    );
    validateFrontComponentTypesOrThrow({
      source: input.input.source,
      typeReferences: input.typeReferences,
    });
    const built = await buildFrontComponent({
      input: input.input,
      sharedDependencies: {
        checksum: manifest.checksum,
        exportNamesBySpecifier: new Map(Object.entries(manifest.exports)),
      },
    });
    const {
      compiledSource,
      checksum,
      sharedDependenciesChecksum,
      hasSdkClientImport,
    } = built;
    const result = {
      success: true as const,
      builtCode: compiledSource,
      checksum,
      sharedDependenciesChecksum,
      hasSdkClientImport,
    };
    return checkResponseSizeOrThrow(result);
  } catch (error) {
    if (
      !(
        error instanceof FrontComponentBuildException ||
        (error instanceof CustomError && error.code === 'OUTPUT_TOO_LARGE') ||
        (error instanceof Error &&
          /^Build failed with \d+ error/.test(error.message))
      )
    ) {
      throw error;
    }
    return {
      success: false as const,
      error: error.message,
      ...(error instanceof CustomError ? { code: error.code } : {}),
    };
  }
};

const checkResponseSizeOrThrow = <TResult>(result: TResult): TResult => {
  if (
    Buffer.byteLength(JSON.stringify(result)) >
    FRONT_COMPONENT_BUILDER_MAX_PAYLOAD_BYTES
  ) {
    throw new FrontComponentBuildException({
      message: 'Component build exceeds the builder response limit.',
      code: 'INVALID_INPUT',
    });
  }
  return result;
};
