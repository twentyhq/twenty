// Each request names the client it goes through, since the proxy reaches each kind differently.
export const OUTBOUND_REQUESTS_LOGIC_FUNCTION_SOURCE = `import https from 'https';

type OutboundRequest = {
  url: string;
  client: 'fetch' | 'default-agent' | 'self-made-agent' | 'kept-alive-agent';
};

// Kept across runs of the same container, like a client an SDK builds once.
let keptAliveAgent: https.Agent | undefined;

type RequestError = { code?: string; cause?: { code?: string } };

const describeError = (error: RequestError): string =>
  error?.cause?.code ?? error?.code ?? String(error);

const getThroughAgent = (url: string, agent?: https.Agent): Promise<string> =>
  new Promise((resolve) => {
    https
      .get(url, agent ? { agent } : {}, (response) => {
        response.resume();
        resolve(\`status \${response.statusCode}\`);
      })
      .on('error', (error: RequestError) => resolve(describeError(error)));
  });

const send = ({ url, client }: OutboundRequest): Promise<string> => {
  if (client === 'fetch') {
    return fetch(url, { redirect: 'manual' }).then(
      (response) => \`status \${response.status}\`,
      describeError,
    );
  }

  if (client === 'kept-alive-agent') {
    keptAliveAgent ??= new https.Agent({ keepAlive: true });

    return getThroughAgent(url, keptAliveAgent);
  }

  return getThroughAgent(
    url,
    client === 'self-made-agent' ? new https.Agent({ keepAlive: false }) : undefined,
  );
};

export const main = async ({
  requests,
  isEgressProxyEnvReported = false,
}: {
  requests: OutboundRequest[];
  isEgressProxyEnvReported?: boolean;
}): Promise<object> => ({
  outcomes: await Promise.all(requests.map(send)),
  ...(isEgressProxyEnvReported && {
    isEgressProxyUrlInEnv: 'TWENTY_EGRESS_PROXY_URL' in process.env,
  }),
});`;
