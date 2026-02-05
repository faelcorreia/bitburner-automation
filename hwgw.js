
import { HWGW } from "core/hwgw";
import { Utils } from "lib/utils";
import { UI } from "lib/ui";

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "HWGW"));
    let hwgw = new HWGW(ns);
    let utils = new Utils(ns);
    utils.killOthers();
    
    await hwgw.deploy();
};