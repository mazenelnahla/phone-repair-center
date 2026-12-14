import { BlockList, isIPv4 } from "node:net";
import { networkInterfaces } from "node:os";

export function getLocalAddresses(peer) {
  if (peer && !isIPv4(peer)) return [];
  const addresses = new Set();
  for (const entry of Object.values(networkInterfaces()).flat()) {
    if (entry.internal || entry.family !== "IPv4" || !entry.cidr) continue;
    if (peer) {
      const subnet = new BlockList();
      subnet.addSubnet(entry.address, Number(entry.cidr.split("/")[1]));
      if (!subnet.check(peer)) continue;
    }
    addresses.add(entry.address);
  }
  return [...addresses];
}
