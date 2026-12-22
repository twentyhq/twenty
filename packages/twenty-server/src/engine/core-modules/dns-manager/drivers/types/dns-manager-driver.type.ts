import { type DnsHostname } from 'src/engine/core-modules/dns-manager/types/dns-hostname.type';

export type DnsHostnameNameInput = {
  hostname: string;
  isPublicDomain?: boolean;
};

export type DnsHostnameIdInput = {
  hostnameId: string;
  isPublicDomain?: boolean;
};

export type DnsManagerDriver = {
  findHostnames(input: DnsHostnameNameInput): Promise<DnsHostname[]>;
  createHostname(input: DnsHostnameNameInput): Promise<Pick<DnsHostname, 'id'>>;
  restartHostnameValidation(input: DnsHostnameIdInput): Promise<void>;
  deleteHostname(input: DnsHostnameIdInput): Promise<void>;
};
