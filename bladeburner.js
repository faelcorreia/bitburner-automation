import { UI } from "lib/ui";

/** @param {NS} ns  */
export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "BLADEBURNER"));
    while (true) {
        await ns.bladeburner.nextUpdate();
    }
}