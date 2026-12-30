import { completeSocialSignIn } from 'test/integration/graphql/utils/complete-social-sign-in.util';

export const completeGoogleSignIn = (state: Record<string, string>) =>
  completeSocialSignIn({ provider: 'google', state });
