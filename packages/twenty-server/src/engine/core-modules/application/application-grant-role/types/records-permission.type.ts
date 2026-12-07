import { type RECORDS_PERMISSIONS } from 'src/engine/core-modules/application/application-grant-role/constants/records-permissions.constant';

export type RecordsPermission = (typeof RECORDS_PERMISSIONS)[number];
