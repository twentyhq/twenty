import { z } from 'zod';

export const executorSocketUsageSchema = z.object({
  rawTcpConnections: z.number().int().nonnegative(),
  rawTcpPorts: z.array(z.number().int().min(0).max(65535)).max(20),
  udpSends: z.number().int().nonnegative(),
  dnsQueries: z.number().int().nonnegative(),
});
