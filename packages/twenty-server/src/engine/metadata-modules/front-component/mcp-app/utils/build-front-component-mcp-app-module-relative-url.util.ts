import { type FrontComponentMcpAppModuleFileName } from 'src/engine/metadata-modules/front-component/mcp-app/types/front-component-mcp-app-module-file-name.type';

// In the query so access logs leave it out; relative imports drop the query, so each one carries it again
export const buildFrontComponentMcpAppModuleRelativeUrl = ({
  moduleFileName,
  token,
}: {
  moduleFileName: FrontComponentMcpAppModuleFileName;
  token: string;
}): string => `./${moduleFileName}?${new URLSearchParams({ token })}`;
