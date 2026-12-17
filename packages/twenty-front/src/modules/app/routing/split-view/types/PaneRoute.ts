import { type Params, type Path } from 'react-router-dom';

export type PaneRoute = {
  location: Path;
  routePath: string | undefined;
  params: Params;
  standaloneDetailPath?: string;
};
