export type EgressProxyRefusalReason =
  | 'invalid-target'
  | 'invalid-token'
  | 'host-not-allowed'
  | 'dns-failure'
  | 'address-not-allowed'
  | 'upstream-unreachable'
  | 'server-name-mismatch'
  | 'internal-error'
  | 'too-many-connections'
  | 'connection-dropped'
  | 'too-many-tunnels';

export type EgressProxyCloseReason = 'ended' | 'idle' | 'token-expired';

type EgressProxyRunIdentity = {
  workspaceId: string | null;
  logicFunctionId: string | null;
};

type EgressProxyUpstreamConnection = EgressProxyRunIdentity & {
  host: string;
  port: number;
  address: string;
};

export type EgressProxyLogEvent =
  | (EgressProxyRunIdentity & {
      event: 'refused';
      reason: EgressProxyRefusalReason;
      target: string | null;
    })
  | (EgressProxyUpstreamConnection & { event: 'opened' })
  | (EgressProxyUpstreamConnection & {
      event: 'closed';
      closeReason: EgressProxyCloseReason;
      bytesSent: number;
      bytesReceived: number;
      durationMs: number;
    })
  | (EgressProxyUpstreamConnection & {
      event: 'forwarded';
      method: string;
      statusCode: number | null;
      bytesSent: number;
      bytesReceived: number;
      durationMs: number;
    })
  | {
      event: 'crashed';
      origin: NodeJS.UncaughtExceptionOrigin;
      errorCode: string | null;
    };
