export type IdentifyAccountPayload = {
  connectionProviderId: string;
  connectionProviderName: string;
  // Provisional token from the code exchange, persisted only once the account is accepted.
  accessToken: string;
  // OpenID Connect providers only. Core does not verify its signature: it comes straight from the token endpoint.
  idToken: string | null;
};

export type IdentifiedAccount = {
  externalAccountId: string;
  handle?: string;
  // Display name given to the connected account when it is created.
  name?: string;
};

// externalAccountId null is the explicit opt-out of providers without a stable id.
export type IdentifyAccountResult = {
  externalAccountId: string | null;
  handle?: string;
  name?: string;
};
