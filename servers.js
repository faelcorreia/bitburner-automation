import { Network } from "core/network";
import { UI } from "lib/ui";
import { Utils } from "lib/utils"
import * as Config from "config/config"
import { Target } from "models/target";

const FLAGS = [
    ["type", "target"],
    ["loop", false]
];

/** @param {NS} ns */
export async function main(ns) {
    const header = ["SERVER", "USABLE", "HACKABLE", "HACKING", "THREADS", "MONEY %", "MONEY MAX", "SEC %", "RAM", "CORES", "EFFICIENCY", "WEAKEN"];
    let utils = new Utils(ns);
    let network = new Network(ns);
    utils.killOthers();
    let cmd = ns.flags(FLAGS);
    let type = cmd.type;

    // Get threads number of targets being hacked
    while (true) {
        let tableData = [header];
        let servers = network.getServers();
        let beingHacked = {};
        let reverseScripts = {};
        let scripts = network.scripts;
        reverseScripts[scripts.hack.path] = "hack";
        reverseScripts[scripts.weaken.path] = "weaken";
        reverseScripts[scripts.grow.path] = "grow";
        reverseScripts[scripts.self.path] = "self";
        for (let server of servers) {
            if (network.canBeTarget(server)) {
                let processList = ns.ps(server.name);
                for (let j = 0; j < processList.length; j++) {
                    let process = processList[j];
                    if (Object.hasOwn(reverseScripts, process.filename)) {
                        let target = process.args[1];
                        if (!Object.hasOwn(beingHacked, target)) {
                            beingHacked[target] = {
                                threads: {
                                    hack: 0,
                                    weaken: 0,
                                    grow: 0,
                                    self: 0,
                                    total: 0
                                }
                            };
                        }
                        let targetThreads = beingHacked[target].threads;
                        targetThreads[reverseScripts[process.filename]] += process.threads;
                        targetThreads.total += process.threads
                    }
                }
            }
        }

        for (let server of servers) {
            let selected = null;
            switch (type) {
                case "target":
                    selected = network.canBeTarget(server);
                    break;
                case "usable":
                    selected = network.canBeUsed(server);
                    break;
                case "all":
                    selected = true;
                    break;
                default:
                    selected = false;
                    break;
            }
            if (selected) {
                // Get info
                let maxMoney = ns.getServerMaxMoney(server.name);
                let moneyAvailable = ns.getServerMoneyAvailable(server.name);
                let securityLevel = ns.getServerSecurityLevel(server.name);
                let minSecurityLevel = ns.getServerMinSecurityLevel(server.name);
                let maxRam = ns.getServerMaxRam(server.name);
                let weakenTime = ns.getWeakenTime(server.name);
                let hackable = ns.getServerRequiredHackingLevel(server.name) <= ns.getHackingLevel();
                let moneyPercent = moneyAvailable / maxMoney;
                moneyPercent = Number.isNaN(moneyPercent) ? 0 : moneyPercent;
                // Formats money percent with color
                if (moneyPercent == 0) {
                    moneyPercent = UI.styleText(ns.formatPercent(moneyPercent, 2), { color: "red", bold: true });
                } else if (moneyPercent == 1) {
                    moneyPercent = UI.styleText(ns.formatPercent(moneyPercent, 2), { color: "green", bold: true });
                } else {
                    moneyPercent = UI.styleText(ns.formatPercent(moneyPercent, 2), { color: "yellow", bold: true });
                }
                let securityPercent = securityLevel / minSecurityLevel;
                // Formats security percent with color
                if (securityPercent >= 2) {
                    securityPercent = UI.styleText(ns.formatPercent(securityPercent, 2), { color: "red", bold: true });
                } else if (securityPercent == 1) {
                    securityPercent = UI.styleText(ns.formatPercent(securityPercent, 2), { color: "green", bold: true });
                } else {
                    securityPercent = UI.styleText(ns.formatPercent(securityPercent, 2), { color: "yellow", bold: true });
                }
                // Create visualization of current threads for hacking
                let threads = "N/A";
                if (Object.hasOwn(beingHacked, server.name)) {
                    if (beingHacked[server.name].threads.self > 0) {
                        threads = beingHacked[server.name].threads.self.toString();
                    } else {
                        threads = (beingHacked[server.name].threads.hack) + "/" +
                            (beingHacked[server.name].threads.weaken) + "/" +
                            (beingHacked[server.name].threads.grow)
                    }
                }
                // Get efficiency in percentage
                let efficiency = new Target(server).getEfficiency();
                // Save server data
                let serverData = [
                    UI.styleText(server.name, { color: "cyan", bold: true }),
                    network.canBeUsed(server) ? "YES" : "NO",
                    hackable ? "YES" : "NO",
                    Object.hasOwn(beingHacked, server.name) ? "YES" : "NO",
                    threads,
                    ns.formatNumber(maxMoney, 4),
                    moneyPercent,
                    securityPercent,
                    ns.formatRam(maxRam, 0),
                    ns.getServer(server.name).cpuCores,
                    ns.formatPercent(efficiency),
                    utils.millisecondsToTimeString(weakenTime),
                    efficiency
                ];
                tableData.push(serverData);
            }
        }
        if (tableData.length > 1) {
            tableData = utils.sortTableByColumn(tableData, tableData[1].length - 1, (a, b) => b - a); // Sort by MAX MONEY descending
            let tableView = UI.generateTableView(tableData);
            if (cmd.loop) {
                ns.ui.clearTerminal();
            }
            ns.tprint(UI.generateBanner(ns, "SERVERS"));
            ns.tprint("\n" + tableView);
        }
        if (!cmd.loop) {
            break;
        }
        await ns.sleep(Config.VISUALIZATION_INTERVAL);
    }
}

export function autocomplete(data, args) {
    let types = ["target", "usable", "all"];
    if (args[args.length - 1] == "--type" || (args[args.length - 2] == "--type" && !types.includes(args[args.length - 1])))
        return types;
    return FLAGS.map(x => "--" + x[0]);
}