import { type FrontComponentDTO } from 'src/engine/metadata-modules/front-component/dtos/front-component.dto';

export type FrontComponentMcpAppFrontComponent = Pick<
  FrontComponentDTO,
  | 'id'
  | 'name'
  | 'applicationId'
  | 'builtComponentPath'
  | 'builtComponentChecksum'
  | 'usesSdkClient'
>;
