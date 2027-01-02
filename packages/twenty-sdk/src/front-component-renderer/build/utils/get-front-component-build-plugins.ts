import type * as esbuild from 'esbuild';
import {
  createJsxRuntimeRemoteWrapperPlugin,
  createSharedDependenciesShimPlugin,
  jsxTransformToRemoteDomWorkerFormatPlugin,
  type SharedDependenciesBuildContext,
} from 'twenty-shared/front-component-build';
import { isDefined } from 'twenty-shared/utils';

import { cssInjectionPlugin } from '../css-injection-plugin';
import { createPreactAliasPlugin } from '../preact-alias-plugin';
import { stripCommentsPlugin } from '../strip-comments-plugin';

type GetFrontComponentBuildPluginsOptions = {
  usePreact?: boolean;
  getSharedDependenciesBuildContext?: () => SharedDependenciesBuildContext | null;
};

export const getFrontComponentBuildPlugins = (
  options?: GetFrontComponentBuildPluginsOptions,
): esbuild.Plugin[] => [
  ...(isDefined(options?.getSharedDependenciesBuildContext)
    ? [
        createSharedDependenciesShimPlugin({
          getSharedDependenciesBuildContext:
            options.getSharedDependenciesBuildContext,
        }),
      ]
    : []),
  createJsxRuntimeRemoteWrapperPlugin(
    options?.usePreact ? { usePreact: true } : undefined,
  ),
  ...(options?.usePreact ? [createPreactAliasPlugin()] : []),
  jsxTransformToRemoteDomWorkerFormatPlugin,
  cssInjectionPlugin,
  stripCommentsPlugin,
];
