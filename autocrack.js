import { UI } from "lib/ui";
import { Utils } from "lib/utils";
import { Autocrack } from "core/autocrack";
import * as Config from "config/config"

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "AUTOCRACK"));
    let utils = new Utils(ns);
    utils.killOthers();

    // Argument flags
    let cmd = ns.flags([
        ['loop', false]
    ]);
    let loop = cmd.loop;

    let autoCrack = new Autocrack(ns);

    // Starting Autocrack
    while (true) {
        ns.print("Auto cracking servers...")
        autoCrack.start();

        if (!loop) {
            break;
        }
        await ns.sleep(Config.TASK_INTERVAL);
    }
}