export type DnsHostname = {
  id: string;
  hostname: string;
  certificateRecord: { key: string; value: string };
  recordStatuses: { redirection: string; ssl: string };
};
