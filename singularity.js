import { SingularityFactions } from "core/singularity/factions";
import { SingularityServers } from "core/singularity/servers"

/** @param {NS} ns */
export async function main(ns) {
    let singularityServers = new SingularityServers(ns);
    let singularityFactions = new SingularityFactions(ns);

    await singularityServers.backdoorServers();

    singularityFactions.joinFactions();
    ns.tprint("Singularity script finished");
}