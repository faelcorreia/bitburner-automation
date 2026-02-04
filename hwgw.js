
import { HWGW } from "core/hwgw";
import { Figlet } from "vendor/figlet";

const BANNER = "\n" + Figlet.write("HWGW", "ansishadow");

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);
    let hwgw = new HWGW(ns);
    ns.tprint("Using " + ns.formatRam(hwgw.utils.getCurrentScriptRAMUsage()) + " of RAM");

    await hwgw.deploy();
};