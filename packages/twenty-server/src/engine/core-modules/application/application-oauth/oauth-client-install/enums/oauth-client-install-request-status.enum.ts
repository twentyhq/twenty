import { registerEnumType } from '@nestjs/graphql';

export enum OAuthClientInstallRequestStatus {
  NOT_NEEDED = 'NOT_NEEDED',
  CAN_REQUEST = 'CAN_REQUEST',
  PENDING = 'PENDING',
  DECLINED = 'DECLINED',
}

registerEnumType(OAuthClientInstallRequestStatus, {
  name: 'OAuthClientInstallRequestStatus',
});
