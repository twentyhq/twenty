export type OAuthDiscovery = {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  registration_endpoint: string;
  authorization_response_iss_parameter_supported?: boolean;
};
