import { Servers } from "lib/singularity/servers"

/** @param {NS} ns */
export async function main(ns) {
    let singularityServers = new Servers(ns);

    await singularityServers.backdoorServers();
    ns.tprint("Singularity script finished")
}