
import { HWGW } from "core/hwgw";
import { Utils } from "lib/utils";
import { Figlet } from "vendor/figlet";

const BANNER = "\n" + Figlet.write("HWGW", "ansishadow");

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);
    let hwgw = new HWGW(ns);
    let utils = new Utils(ns);
    utils.killOthers();
    ns.tprint("Using " + ns.formatRam(utils.getCurrentScriptRAMUsage()) + " of RAM");

    await hwgw.deploy();
};