import { Autocrack } from "core/autocrack";
import { SingularityPrograms } from "core/singularity/programs";
import { UI } from "lib/ui";

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(`\n${UI.generateBanner(ns, "DARKWEB")}`);
    let singularityPrograms = new SingularityPrograms(ns);
    let autoCrack = new Autocrack(ns);

    if (singularityPrograms.purchaseNextPrograms()) {
        ns.tprint("Purchased one or more programs from the dark web");
        ns.tprint("Running autocrack to root new servers");
        autoCrack.start();
    }
}