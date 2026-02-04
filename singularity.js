import { SingularityFactions } from "core/singularity/factions";
import { SingularityPrograms } from "core/singularity/programs";
import { SingularityServers } from "core/singularity/servers"

/** @param {NS} ns */
export async function main(ns) {
    let singularityPrograms = new SingularityPrograms(ns);
    let singularityServers = new SingularityServers(ns);
    let singularityFactions = new SingularityFactions(ns);

    if (singularityPrograms.purchaseTor()) {
        ns.tprint("Tor purchased");
    }
    singularityPrograms.purchaseNextProgram();

    await singularityServers.backdoorServers();

    singularityFactions.joinFactions();
    ns.tprint("Singularity script finished");
}