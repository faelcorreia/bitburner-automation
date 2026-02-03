import { Factions } from "lib/singularity/factions";
import { Servers } from "lib/singularity/servers"

/** @param {NS} ns */
export async function main(ns) {
    let singularityServers = new Servers(ns);
    let singularityFactions = new Factions(ns);

    await singularityServers.backdoorServers();

    singularityFactions.joinFactions();
    ns.tprint("Singularity script finished")
}