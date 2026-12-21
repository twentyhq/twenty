import { Address6 } from 'ip-address';

export const getClientNetworkFromIp = (ip: string): string => {
  if (!Address6.isValid(ip)) {
    return ip;
  }

  const address = new Address6(`${ip}/64`);

  return address.isMapped4()
    ? address.to4().correctForm()
    : address.networkForm();
};
