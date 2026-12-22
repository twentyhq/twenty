export type CustomHostname = {
  id: string;
  hostname: string;
  certificateCnameRecord: { key: string; value: string };
  recordStatuses: { redirection: string; ssl: string };
};
