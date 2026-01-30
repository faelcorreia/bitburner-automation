// File: spender.js

import { Servers } from "./lib/servers";
import { Hacknet } from "./lib/hacknet";
import { Utils } from "lib/utils";

const ALLOWED_PERCENTAGE = 1;

// Default delay in minutes to run again
const LOOP_DELAY = 5;

const BANNER = `
███████╗██████╗ ███████╗███╗   ██╗██████╗ ███████╗██████╗ 
██╔════╝██╔══██╗██╔════╝████╗  ██║██╔══██╗██╔════╝██╔══██╗
███████╗██████╔╝█████╗  ██╔██╗ ██║██║  ██║█████╗  ██████╔╝
╚════██║██╔═══╝ ██╔══╝  ██║╚██╗██║██║  ██║██╔══╝  ██╔══██╗
███████║██║     ███████╗██║ ╚████║██████╔╝███████╗██║  ██║
╚══════╝╚═╝     ╚══════╝╚═╝  ╚═══╝╚═════╝ ╚══════╝╚═╝  ╚═╝
`;

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);

    let utils = new Utils(ns);

    utils.killOthers();

    ns.tprint("Using " + ns.formatRam(utils.getCurrentScriptRAMUsage()) + " of RAM");

    // Argument flags
    let cmd = ns.flags([
        ['loop', false],
        ['keep', false]
    ]);
    let loop = cmd.loop;
    let keepMoneyForProgram = cmd.keep;

    // Define default print method
    let print = ns.tprint;
    if (loop) {
        print = ns.print;
    }

    // Creating objects
    let servers = new Servers(ns, print);
    let hacknet = new Hacknet(ns, print);

    // Starting Spender
    while (true) {
        // Defining budget
        let currentMoney = ns.getPlayer().money;

        // Checking the next program upgrade and removing this from the budget
        if (keepMoneyForProgram) {
            let programs = utils.getPrograms();
            let programPriceToWait = Number.POSITIVE_INFINITY;
            let programToWait = null;
            for (let program in programs) {
                if (!programs[program].present) {
                    if (programs[program].price < programPriceToWait) {
                        programPriceToWait = programs[program].price;
                        programToWait = programs[program].name;
                    }
                }
            }
            if (programToWait != null) {
                if (currentMoney > programPriceToWait) {
                    currentMoney -= programPriceToWait;
                    print("Keeping $" + ns.formatNumber(programPriceToWait) + " for " + programToWait);
                } else {
                    currentMoney = 0;
                    print("Next program's price to buy is greater than current money (" + programToWait + ": $" + ns.formatNumber(programPriceToWait) + ")");
                }
            }
        }

        // Defining budget
        let budget = currentMoney * ALLOWED_PERCENTAGE;

        if (budget > 0) {
            let serversBudget = budget * 0.5;
            let hacknetBudget = budget * 0.5;
            print("Using " + ns.formatPercent(budget / ns.getPlayer().money) + " ($" + ns.formatNumber(budget) + ") of current money");
            print("Budget for servers: $" + ns.formatNumber(serversBudget))
            print("Budget for Hacknet: $" + ns.formatNumber(hacknetBudget))
            print("---")
            print("Starting server management...");
            let spentOnServers = servers.manageServers(serversBudget);
            if (spentOnServers == 0) {
                print("No upgrade or purchase possible with defined budget")
            }
            if ((serversBudget - spentOnServers) > 0) {
                print("Budget not used by servers ($" + ns.formatNumber(serversBudget - spentOnServers) + ") will be destined for Hacknet")
            }
            print("Starting Hacknet management...");
            let spentOnHacknet = hacknet.manageHacknet(hacknetBudget + (serversBudget - spentOnServers));
            if (spentOnHacknet == 0) {
                print("No upgrade or purchase possible with defined budget ($" + ns.formatNumber(budget) + ")")
            }
        }

        if (!loop) {
            break;
        }
        await ns.sleep(LOOP_DELAY * 60 * 1000);
    }
}