import { type EgressProxyLogEvent } from '../types/egress-proxy-log-event.type';

export const writeLogEvent = (logEvent: EgressProxyLogEvent): void => {
  process.stdout.write(
    `${JSON.stringify({ time: new Date().toISOString(), ...logEvent })}\n`,
  );
};
