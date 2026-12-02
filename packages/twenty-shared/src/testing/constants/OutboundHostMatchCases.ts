type OutboundHostMatchCase = {
  host: string;
  allowedOutboundHosts: string[];
  isAllowed: boolean;
};

// Shared so the logic function guard's own copy of the matcher runs the same cases.
export const OUTBOUND_HOST_MATCH_CASES: OutboundHostMatchCase[] = [
  {
    host: 'api.example.com',
    allowedOutboundHosts: ['api.example.com'],
    isAllowed: true,
  },
  {
    host: 'API.Example.COM',
    allowedOutboundHosts: ['api.example.com'],
    isAllowed: true,
  },
  {
    host: 'api.example.com.',
    allowedOutboundHosts: ['api.example.com'],
    isAllowed: true,
  },
  {
    host: 'api.example.com..',
    allowedOutboundHosts: ['api.example.com'],
    isAllowed: false,
  },
  {
    host: 'api.example.com:443',
    allowedOutboundHosts: ['api.example.com'],
    isAllowed: false,
  },
  {
    host: 'other.example.com',
    allowedOutboundHosts: ['api.example.com'],
    isAllowed: false,
  },
  {
    host: 'eu.api.example.com',
    allowedOutboundHosts: ['api.example.com'],
    isAllowed: false,
  },
  {
    host: 'api.example.com.attacker.com',
    allowedOutboundHosts: ['api.example.com'],
    isAllowed: false,
  },
  { host: '', allowedOutboundHosts: ['api.example.com'], isAllowed: false },
  { host: 'api.example.com', allowedOutboundHosts: [], isAllowed: false },
  {
    host: 'api.example.com',
    allowedOutboundHosts: ['*.example.com'],
    isAllowed: true,
  },
  {
    host: 'eu.api.example.com',
    allowedOutboundHosts: ['*.example.com'],
    isAllowed: true,
  },
  {
    host: 'API.EXAMPLE.COM.',
    allowedOutboundHosts: ['*.example.com'],
    isAllowed: true,
  },
  {
    host: 'example.com',
    allowedOutboundHosts: ['*.example.com'],
    isAllowed: false,
  },
  {
    host: 'attackerexample.com',
    allowedOutboundHosts: ['*.example.com'],
    isAllowed: false,
  },
  {
    host: 'example.com.attacker.com',
    allowedOutboundHosts: ['*.example.com'],
    isAllowed: false,
  },
  {
    host: 'cdn.other.com',
    allowedOutboundHosts: ['api.example.com', '*.other.com'],
    isAllowed: true,
  },
  {
    host: '[2001:DB8::1]',
    allowedOutboundHosts: ['2001:db8::1'],
    isAllowed: true,
  },
];
