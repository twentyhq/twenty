import { buildModuleImportContextPattern } from '@/application/buildModuleImportContextPattern';

export const rewriteModuleImportSpecifiers = ({
  source,
  urlBySpecifier,
}: {
  source: string;
  urlBySpecifier: Record<string, string>;
}): string => {
  let rewrittenSource = source;

  for (const [specifier, url] of Object.entries(urlBySpecifier)) {
    rewrittenSource = rewrittenSource.replace(
      buildModuleImportContextPattern(specifier),
      (_fullMatch, importContext: string, quote: string) =>
        `${importContext}${quote}${url}${quote}`,
    );
  }

  return rewrittenSource;
};
