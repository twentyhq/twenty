import { registerEnumType } from '@nestjs/graphql';

export enum ApplicationRecordsPermission {
  CAN_READ_ALL_RECORDS = 'CAN_READ_ALL_RECORDS',
  CAN_CREATE_ALL_RECORDS = 'CAN_CREATE_ALL_RECORDS',
  CAN_UPDATE_ALL_RECORDS = 'CAN_UPDATE_ALL_RECORDS',
  CAN_SOFT_DELETE_ALL_RECORDS = 'CAN_SOFT_DELETE_ALL_RECORDS',
  CAN_DESTROY_ALL_RECORDS = 'CAN_DESTROY_ALL_RECORDS',
}

registerEnumType(ApplicationRecordsPermission, {
  name: 'ApplicationRecordsPermission',
});
