import { FRONT_COMPONENT_SHARED_RUNTIME_GLOBAL_KEY } from '@/remote/shared-runtime/constants/FrontComponentSharedRuntimeGlobalKey';
import { connectToFrontComponentSharedRuntime } from '@/remote/shared-runtime/utils/connectToFrontComponentSharedRuntime';

export const createSharedDependenciesShimModuleBlobUrl = async ({
  runtimeFrameName,
  sharedDependenciesSource,
}: {
  runtimeFrameName: string;
  sharedDependenciesSource: string;
}): Promise<string> => {
  const sharedRuntimeApi =
    await connectToFrontComponentSharedRuntime(runtimeFrameName);

  sharedRuntimeApi.registerSurface(window);
  window.addEventListener('pagehide', () =>
    sharedRuntimeApi.unregisterSurface(window),
  );

  const { namespaceId, exportNames } =
    await sharedRuntimeApi.loadSharedDependencies(sharedDependenciesSource);

  const shimSource = [
    `const namespace = window.parent.frames[${JSON.stringify(runtimeFrameName)}][${JSON.stringify(FRONT_COMPONENT_SHARED_RUNTIME_GLOBAL_KEY)}].getSharedDependencies(${JSON.stringify(namespaceId)});`,
    ...exportNames.map((exportName) =>
      exportName === 'default'
        ? 'export default namespace.default;'
        : `export const ${exportName} = namespace[${JSON.stringify(exportName)}];`,
    ),
  ].join('\n');

  return URL.createObjectURL(
    new Blob([shimSource], { type: 'text/javascript' }),
  );
};
