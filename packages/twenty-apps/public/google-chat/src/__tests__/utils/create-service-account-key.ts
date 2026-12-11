import { exportPKCS8, generateKeyPair } from 'jose';

export const createServiceAccountKey = async () => {
  const { privateKey, publicKey } = await generateKeyPair('RS256', {
    extractable: true,
  });

  return {
    publicKey,
    json: JSON.stringify({
      client_email: 'twenty-chat-bot@project.iam.gserviceaccount.com',
      private_key: await exportPKCS8(privateKey),
      private_key_id: 'key-1',
    }),
  };
};
