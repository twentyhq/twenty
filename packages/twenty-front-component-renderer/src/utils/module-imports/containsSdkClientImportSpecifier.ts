import {
  buildModuleImportContextPattern,
  SDK_CLIENT_IMPORT_SPECIFIERS,
} from 'twenty-shared/application';

export const containsSdkClientImportSpecifier = (source: string): boolean =>
  Object.values(SDK_CLIENT_IMPORT_SPECIFIERS).some((specifier) =>
    buildModuleImportContextPattern(specifier).test(source),
  );
