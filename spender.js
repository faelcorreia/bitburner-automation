// File: spender.js

import { PurchasedServers } from "./lib/purchasedServers";
import { Hacknet } from "./lib/hacknet";
import { Utils } from "lib/utils";
import { Figlet } from "vendor/figlet";

const BUDGET_PERCENTAGE = 1;

// Default delay in minutes to run again
const LOOP_DELAY = 5;

const BANNER = "\n" + Figlet.write("SPENDER", "ansishadow");

const OPTIONS = [
    ['loop', false],
    ['keep', false],
    ['hacknet', false]
];

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);

    let utils = new Utils(ns);

    utils.killOthers();

    ns.tprint("Using " + ns.formatRam(utils.getCurrentScriptRAMUsage()) + " of RAM");

    // Argument flags
    let cmd = ns.flags(OPTIONS);
    let loop = cmd.loop;
    let keepMoneyForProgram = cmd.keep;
    let manageHacknet = cmd.hacknet;

    // Define default print method
    let print = ns.tprint;
    if (loop) {
        print = ns.print;
    }

    // Creating objects
    let purchasedServers = new PurchasedServers(ns, print);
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
        let budget = currentMoney * BUDGET_PERCENTAGE;

        if (budget > 0) {
            let purchasedServerPercentage = 1;
            let hacknetPercentage = 0;
            if (manageHacknet) {
                purchasedServerPercentage = 0.5;
                hacknetPercentage = 0.5;
            }
            let purchasedServersBudget = budget * purchasedServerPercentage;
            let hacknetBudget = budget * hacknetPercentage;
            print("Using " + ns.formatPercent(budget / ns.getPlayer().money) + " ($" + ns.formatNumber(budget) + ") of current money");
            print("Budget for servers: $" + ns.formatNumber(purchasedServersBudget))
            print("Budget for Hacknet: $" + ns.formatNumber(hacknetBudget))
            print("---")
            print("Starting purchased servers management...");
            let spentOnPurchasedServers = purchasedServers.managePurchasedServers(purchasedServersBudget);
            if (spentOnPurchasedServers == 0) {
                print("No upgrade or purchase possible with defined budget")
            }
            if ((purchasedServersBudget - spentOnPurchasedServers) > 0 && manageHacknet) {
                print("Budget not used by servers ($" + ns.formatNumber(purchasedServersBudget - spentOnPurchasedServers) + ") will be destined for Hacknet")
            }
            if (manageHacknet) {
                print("Starting Hacknet management...");
                let spentOnHacknet = hacknet.manageHacknet(hacknetBudget + (purchasedServersBudget - spentOnPurchasedServers));
                if (spentOnHacknet == 0) {
                    print("No upgrade or purchase possible with defined budget ($" + ns.formatNumber(budget) + ")")
                }
            }
        }

        if (!loop) {
            break;
        }
        await ns.sleep(LOOP_DELAY * 60 * 1000);
    }
}

export function autocomplete(data, args) {
    return OPTIONS.map(x => "--" + x[0]);
}