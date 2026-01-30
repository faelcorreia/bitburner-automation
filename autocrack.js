// File: autocrack.js

import { Hacking } from "./lib/hacking";
import { Utils } from "lib/utils";


// Default delay in minutes to run again
const LOOP_DELAY = 1;

const BANNER = `
 █████╗ ██╗   ██╗████████╗ ██████╗  ██████╗██████╗  █████╗  ██████╗██╗  ██╗
██╔══██╗██║   ██║╚══██╔══╝██╔═══██╗██╔════╝██╔══██╗██╔══██╗██╔════╝██║ ██╔╝
███████║██║   ██║   ██║   ██║   ██║██║     ██████╔╝███████║██║     █████╔╝ 
██╔══██║██║   ██║   ██║   ██║   ██║██║     ██╔══██╗██╔══██║██║     ██╔═██╗ 
██║  ██║╚██████╔╝   ██║   ╚██████╔╝╚██████╗██║  ██║██║  ██║╚██████╗██║  ██╗
╚═╝  ╚═╝ ╚═════╝    ╚═╝    ╚═════╝  ╚═════╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝
`;

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);
    let utils = new Utils(ns);
    utils.killOthers();
    ns.tprint("Using " + ns.formatRam(utils.getCurrentScriptRAMUsage()) + " of RAM");

    // Argument flags
    let cmd = ns.flags([
        ['loop', false]
    ]);
    let loop = cmd.loop;

    // Define default print method
    let print = ns.tprint;
    if (loop) {
        print = ns.print;
    }

    let hacking = new Hacking(ns, print);

    // Starting Autocrack
    while (true) {
        print("Auto cracking servers...")
        hacking.autoCrack();

        if (!loop) {
            break;
        }
        await ns.sleep(LOOP_DELAY * 60 * 1000);
    }
}