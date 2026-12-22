import { type CustomHostnameRecordStatus } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-record-status.type';

export type CustomHostname = {
  id: string;
  hostname: string;
  certificateCnameRecord: { key: string; value: string };
  recordStatuses: {
    redirection: CustomHostnameRecordStatus;
    ssl: CustomHostnameRecordStatus;
  };
};
