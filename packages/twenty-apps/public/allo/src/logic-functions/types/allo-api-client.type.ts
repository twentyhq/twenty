import { type AlloApiKeyInfo } from 'src/logic-functions/types/allo-api-key-info.type';

export type AlloApiClient = {
  getApiKeyInfo: () => Promise<AlloApiKeyInfo>;
};
