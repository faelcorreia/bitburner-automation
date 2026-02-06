import { Autocrack } from "core/autocrack";
import { SingularityFactions } from "core/singularity/factions";
import { SingularityPrograms } from "core/singularity/programs";
import { SingularityServers } from "core/singularity/servers"

/** @param {NS} ns */
export async function main(ns) {
    let singularityPrograms = new SingularityPrograms(ns);
    let singularityServers = new SingularityServers(ns);
    let singularityFactions = new SingularityFactions(ns);
    let autoCrack = new Autocrack(ns);

    if (singularityPrograms.purchaseNextPrograms()) {
        ns.tprint("Purchased one or more programs from the dark web");
        ns.tprint("Running autocrack to root new servers");
        autoCrack.start();
    }

    await singularityServers.backdoorServers();

    singularityFactions.joinFactions();
    ns.tprint("Singularity script finished");
}