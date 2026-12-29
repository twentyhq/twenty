// Claim names come from OpenID Connect Core §5.1, so generic clients can read them
export type OAuthUserinfoResponse = {
  sub: string;
  given_name: string;
  family_name: string;
  email: string;
  locale: string;
};
