import { type CustomHostnameIdInput } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-id-input.type';
import { type CustomHostnameInput } from 'src/engine/core-modules/custom-hostname/types/custom-hostname-input.type';
import { type CustomHostname } from 'src/engine/core-modules/custom-hostname/types/custom-hostname.type';

export type CustomHostnameDriver = {
  listHostnames(): Promise<CustomHostname[]>;
  findHostnames(input: CustomHostnameInput): Promise<CustomHostname[]>;
  createHostname(
    input: CustomHostnameInput,
  ): Promise<Pick<CustomHostname, 'id'>>;
  restartHostnameValidation(input: CustomHostnameIdInput): Promise<void>;
  deleteHostname(input: CustomHostnameIdInput): Promise<void>;
};
