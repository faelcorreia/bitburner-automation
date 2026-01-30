// File: orchestrator.js

import { Servers } from "./lib/servers";
import { Hacknet } from "./lib/hacknet";
import { Hacking } from "./lib/hacking";
import { Utils } from "lib/utils";


const DEFAULT_ALLOWED_PERCENTAGE = 1;

// Default delay in minutes to run again in background
const DEFAULT_BACKGROUND_DELAY = 10;

const DEFAULT_STRATEGY = null;

const BANNER = `
 ██████╗ ██████╗  ██████╗██╗  ██╗███████╗███████╗████████╗██████╗  █████╗ ████████╗ ██████╗ ██████╗ 
██╔═══██╗██╔══██╗██╔════╝██║  ██║██╔════╝██╔════╝╚══██╔══╝██╔══██╗██╔══██╗╚══██╔══╝██╔═══██╗██╔══██╗
██║   ██║██████╔╝██║     ███████║█████╗  ███████╗   ██║   ██████╔╝███████║   ██║   ██║   ██║██████╔╝
██║   ██║██╔══██╗██║     ██╔══██║██╔══╝  ╚════██║   ██║   ██╔══██╗██╔══██║   ██║   ██║   ██║██╔══██╗
╚██████╔╝██║  ██║╚██████╗██║  ██║███████╗███████║   ██║   ██║  ██║██║  ██║   ██║   ╚██████╔╝██║  ██║
 ╚═════╝ ╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝╚══════╝   ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝    ╚═════╝ ╚═╝  ╚═╝
`;

/** @param {NS} ns */
export async function main(ns) {
    ns.tprint(BANNER);
    
    var utils = new Utils(ns);

    utils.killOthers();

    ns.tprint("Using " + ns.formatRam(utils.getCurrentScriptRAMUsage()) + " of RAM");

    // Argument flags
    var cmd = ns.flags([
        ['percent', DEFAULT_ALLOWED_PERCENTAGE],
        ['background', false],
        ['deploy', false],
        ['delay', DEFAULT_BACKGROUND_DELAY],
        ['keep', false],
        ['strategy', DEFAULT_STRATEGY]
    ]);
    var allowedPercentage = cmd.percent;
    var runInBackground = cmd.background;
    var runDeployHacking = cmd.deploy;
    var backgroundDelay = cmd.delay;
    var keepMoneyForProgram = cmd.keep;
    var hackingStrategy = cmd.strategy;

    // Define default print method
    var print = ns.tprint;
    if (runInBackground) {
        print = ns.print;
    }

    // Defining budget
    var currentMoney = ns.getPlayer().money;

    // Checking the next program upgrade and removing this from the budget
    if (keepMoneyForProgram) {
        var programs = utils.getPrograms();
        var programPriceToWait = Number.POSITIVE_INFINITY;
        var programToWait = null;
        for (var program in programs) {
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
                print("Next program's price to buy is greater than current money (" + programToWait + ": $" + ns.formatNumber(programPriceToWait) + ")");
                ns.exit();
            }
        }
    }

    // Defining budget
    var budget = currentMoney * allowedPercentage;
    var serversBudget = budget * 0.5;
    var hacknetBudget = budget * 0.5;
    print("Using " + ns.formatPercent(budget / ns.getPlayer().money) + " ($" + ns.formatNumber(budget) + ") of current money");
    print("Budget for servers: $" + ns.formatNumber(serversBudget))
    print("Budget for Hacknet: $" + ns.formatNumber(hacknetBudget))
    print("---")

    // Creating objects
    var servers = new Servers(ns, print);
    var hacknet = new Hacknet(ns, print);
    var hacking = new Hacking(ns, print);

    // Starting Orchestrator
    while (true) {
        print("# AUTOCRACK")
        print("Auto cracking servers...")
        hacking.autoCrack();
        print("---")

        print("# MANAGESERVERS")
        print("Starting server management...");
        var spentOnServers = servers.manageServers(serversBudget);
        if (spentOnServers == 0) {
            print("No upgrade or purchase possible with defined budget")
        }
        if ((serversBudget - spentOnServers) > 0) {
            print("Budget not used by servers ($" + ns.formatNumber(serversBudget - spentOnServers) + ") will be destined for Hacknet")
        }
        print("---")

        if ((spentOnServers > 0 || runDeployHacking) && hackingStrategy != null) {
            print("# DEPLOYHACKING")
            print("Starting hacking deploy...");
            hacking.deployHacking(hackingStrategy);
            print("---");
        }

        print("# MANAGEHACKNET")
        print("Starting Hacknet management...");
        var spentOnHacknet = hacknet.manageHacknet(hacknetBudget + (serversBudget - spentOnServers));
        if (spentOnHacknet == 0) {
            print("No upgrade or purchase possible with defined budget ($" + ns.formatNumber(budget) + ")")
        }
        print("---")

        if (!runInBackground) {
            break;
        }

        await ns.sleep(backgroundDelay * 60 * 1000);
    }
}