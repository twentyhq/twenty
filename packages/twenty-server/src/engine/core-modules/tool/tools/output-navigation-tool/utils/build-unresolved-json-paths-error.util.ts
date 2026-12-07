import { EXTRACT_JSON_PATHS_MAX_ERROR_LENGTH } from 'src/engine/core-modules/tool/tools/output-navigation-tool/constants/extract-json-paths-max-error-length.constant';

const ERROR_PREFIX = 'Could not resolve any path.';

export const buildUnresolvedJsonPathsError = (
  unresolvedPaths: { path: string; error: string }[],
): string => {
  let unresolvedPathsError = ERROR_PREFIX;

  for (const [index, { path, error }] of unresolvedPaths.entries()) {
    const pathError = ` ${path}: ${error}`;

    if (
      index > 0 &&
      unresolvedPathsError.length + pathError.length >
        EXTRACT_JSON_PATHS_MAX_ERROR_LENGTH
    ) {
      return `${unresolvedPathsError} ... (${unresolvedPaths.length - index} more unresolved paths in results)`;
    }

    unresolvedPathsError += pathError;
  }

  return unresolvedPathsError;
};
