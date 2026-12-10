export const OUTBOUND_REQUESTS_LOGIC_FUNCTION_SOURCE = `import http from 'http';
import https from 'https';

type OutboundRequest = {
  url: string;
  client: 'fetch' | 'default-agent' | 'self-made-agent' | 'kept-alive-agent';
};

let keptAliveAgent: https.Agent | undefined;

type RequestError = {
  code?: string;
  message?: string;
  stack?: string;
  cause?: { code?: string; message?: string; stack?: string };
};

Error.stackTraceLimit = 100;

const readSymbol = (target: object, description: string): any =>
  (target as Record<symbol, unknown>)[
    Object.getOwnPropertySymbols(target).find(
      (symbol) => symbol.description === description,
    ) ?? Symbol()
  ];

const describeDispatcher = (): string => {
  const globals = globalThis as unknown as Record<symbol, object>;
  const dispatcher =
    globals[Symbol.for('undici.globalDispatcher.2')] ??
    globals[Symbol.for('undici.globalDispatcher.1')];

  if (!dispatcher) {
    return 'no global dispatcher';
  }

  const agents = ['no proxy agent', 'http proxy agent', 'https proxy agent'].map(
    (description) => readSymbol(dispatcher, description),
  );

  return [
    dispatcher.constructor.name,
    ...agents.map((agent, index) =>
      agent
        ? \`\${index}=\${agent.constructor.name}#\${agents.indexOf(agent)} uri=\${readSymbol(agent, 'proxy agent options')?.uri} tunnel=\${readSymbol(agent, 'tunnel proxy')}\`
        : \`\${index}=none\`,
    ),
  ].join(' ');
};

const describeError = (error: RequestError): string => {
  const failure = error?.cause?.code ? error.cause : error;

  return failure?.code === 'ERR_OUTBOUND_HOST_NOT_ALLOWED'
    ? [
        \`\${failure.code} \${failure.message}\`,
        \`node \${process.versions.node}, undici \${process.versions.undici}\`,
        \`env http_proxy=\${process.env.http_proxy} HTTP_PROXY=\${process.env.HTTP_PROXY} no_proxy=\${process.env.no_proxy} NO_PROXY=\${process.env.NO_PROXY}\`,
        \`dispatcher \${describeDispatcher()}\`,
        ...(failure.stack ?? '').split('\\n').slice(1, 80),
      ].join(' | ')
    : (failure?.code ?? String(error));
};

const getAgentModule = (url: string) =>
  url.startsWith('https:') ? https : http;

const getThroughAgent = (url: string, agent?: http.Agent): Promise<string> =>
  new Promise((resolve) => {
    getAgentModule(url)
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
    client === 'self-made-agent'
      ? new (getAgentModule(url).Agent)({ keepAlive: false })
      : undefined,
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
