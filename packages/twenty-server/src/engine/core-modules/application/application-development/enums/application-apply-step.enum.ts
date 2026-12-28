import { registerEnumType } from '@nestjs/graphql';

export enum ApplicationApplyStep {
  APPLICATION_INSTALLS = 'APPLICATION_INSTALLS',
  METADATA_SYNC = 'METADATA_SYNC',
  APPLICATION_UNINSTALLS = 'APPLICATION_UNINSTALLS',
}

registerEnumType(ApplicationApplyStep, { name: 'ApplicationApplyStep' });
