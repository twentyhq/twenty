export type EgressProxyRefusalReason =
  | 'invalid-target'
  | 'invalid-token'
  | 'port-not-allowed'
  | 'host-not-allowed'
  | 'dns-failure'
  | 'address-not-allowed'
  | 'upstream-unreachable'
  | 'server-name-mismatch';

type EgressProxyRunIdentity = {
  workspaceId: string | null;
  logicFunctionId: string | null;
};

export type EgressProxyLogEvent =
  | (EgressProxyRunIdentity & {
      event: 'refused';
      reason: EgressProxyRefusalReason;
      target: string | null;
    })
  | (EgressProxyRunIdentity & {
      event: 'closed';
      host: string;
      port: number;
      address: string;
      bytesSent: number;
      bytesReceived: number;
      durationMs: number;
    });
