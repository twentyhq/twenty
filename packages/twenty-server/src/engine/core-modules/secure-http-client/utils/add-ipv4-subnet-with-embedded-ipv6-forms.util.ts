import { type BlockList } from 'net';

const toIpv6Hextets = (ipv4Address: string): string => {
  const [first, second, third, fourth] = ipv4Address.split('.').map(Number);

  return `${((first << 8) | second).toString(16)}:${((third << 8) | fourth).toString(16)}`;
};

export const addIpv4SubnetWithEmbeddedIpv6Forms = ({
  blockList,
  ipv4Address,
  prefixLength,
}: {
  blockList: BlockList;
  ipv4Address: string;
  prefixLength: number;
}): void => {
  const hextets = toIpv6Hextets(ipv4Address);

  blockList.addSubnet(ipv4Address, prefixLength);
  blockList.addSubnet(`64:ff9b::${hextets}`, 96 + prefixLength, 'ipv6');
  blockList.addSubnet(`::${hextets}`, 96 + prefixLength, 'ipv6');
  blockList.addSubnet(`::ffff:0:${hextets}`, 96 + prefixLength, 'ipv6');
  blockList.addSubnet(`2002:${hextets}::`, 16 + prefixLength, 'ipv6');
};
