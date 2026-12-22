import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';

export type CustomHostnameInput = {
  hostname: string;
  isPublicDomain?: boolean;
};

export type CustomHostnameIdInput = {
  hostnameId: string;
  isPublicDomain?: boolean;
};

export type CustomHostnameDriver = {
  findHostnames(input: CustomHostnameInput): Promise<CustomHostname[]>;
  createHostname(
    input: CustomHostnameInput,
  ): Promise<Pick<CustomHostname, 'id'>>;
  restartHostnameValidation(input: CustomHostnameIdInput): Promise<void>;
  deleteHostname(input: CustomHostnameIdInput): Promise<void>;
};
