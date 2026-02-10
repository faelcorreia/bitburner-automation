import { Network } from "core/network";
import { UI } from "lib/ui";
import { Utils } from "lib/utils"
import * as Config from "config/config"
import { Target } from "models/target";

const FLAGS = [
    ["loop", false]
];

/** @param {NS} ns */
export async function main(ns) {
    const header = ["TARGET", "ATTACKING", "THREADS", "EFFICIENCY", "MONEY MAX", "MONEY %", "SEC %", "BATCH TIME"];
    let utils = new Utils(ns);
    let network = new Network(ns);
    utils.killOthers();
    let cmd = ns.flags(FLAGS);

    while (true) {
        let tableData = [header];
        let servers = network.getServers();
        let beingHacked = {};
        let reverseScripts = {};
        let scripts = network.scripts;

        // Check attacking threads
        reverseScripts[scripts.hack.path] = "hack";
        reverseScripts[scripts.weaken.path] = "weaken";
        reverseScripts[scripts.grow.path] = "grow";
        reverseScripts[scripts.self.path] = "self";
        for (let server of servers) {
            if (network.canBeUsed(server)) {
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
        let totalEfficiency = 0;
        for (let server of servers) {
            if (network.canBeTarget(server)) {
                // Get info
                let maxMoney = ns.getServerMaxMoney(server.name);
                let moneyAvailable = ns.getServerMoneyAvailable(server.name);
                let securityLevel = ns.getServerSecurityLevel(server.name);
                let minSecurityLevel = ns.getServerMinSecurityLevel(server.name);
                let weakenTime = ns.getWeakenTime(server.name);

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

                // Get efficiency (money per thread per second)
                let efficiency = new Target(server).getEfficiency();

                // Create visualization of current threads for hacking
                let threads = "N/A";
                if (Object.hasOwn(beingHacked, server.name)) {
                    if (beingHacked[server.name].threads.self > 0) {
                        threads = beingHacked[server.name].threads.self.toString();
                    } else {
                        threads = (beingHacked[server.name].threads.hack) + "/" +
                            (beingHacked[server.name].threads.weaken) + "/" +
                            (beingHacked[server.name].threads.grow)
                        totalEfficiency += efficiency * beingHacked[server.name].threads.hack;
                    }
                }

                // Save server data
                let serverData = [
                    UI.styleText(server.name, { color: "cyan", bold: true }),
                    server.name in beingHacked ? "YES" : "NO",
                    threads,
                    "$" + ns.formatNumber(efficiency * 1000) + "/t/s",
                    ns.formatNumber(maxMoney, 4),
                    moneyPercent,
                    securityPercent,
                    utils.millisecondsToTimeString(weakenTime + (Config.HWGW_INTERVAL * 2)),
                    efficiency
                ];
                tableData.push(serverData);
            }
        }
        // Shows total threads
        let totalThreads = "N/A"
        let totalSelfThreads = 0;
        let totalHackThreads = 0;
        let totalGrowThreads = 0;
        let totalWeakenThreads = 0;
        for (let serverName in beingHacked) {
            totalSelfThreads += beingHacked[serverName].threads.self;
            totalHackThreads += beingHacked[serverName].threads.hack;
            totalWeakenThreads += beingHacked[serverName].threads.weaken;
            totalGrowThreads += beingHacked[serverName].threads.grow;
        }

        if (totalSelfThreads > 0) {
            totalThreads = totalSelfThreads.toString();
        } else {
            totalThreads = totalHackThreads + "/" +
                totalWeakenThreads + "/" +
                totalGrowThreads;
        }

        tableData.push([
            "",
            "",
            UI.styleText(totalThreads, { bold: true }),
            UI.styleText("$" + ns.formatNumber(totalEfficiency * 1000) + "/s", { bold: true }),
            "",
            "",
            "",
            "",
            "",
            ""
        ])
        if (tableData.length > 1) {
            tableData = utils.sortTableByColumn(tableData, tableData[1].length - 1, (a, b) => b - a);
            let tableView = UI.generateTableView(tableData);
            if (cmd.loop) {
                ns.ui.clearTerminal();
            }
            ns.tprint(UI.generateBanner(ns, "TARGETS"));
            ns.tprint("\n" + tableView);
        }
        if (!cmd.loop) {
            break;
        }
        await ns.sleep(Config.VISUALIZATION_INTERVAL);
    }
}

export function autocomplete() {
    return FLAGS.map(x => "--" + x[0]);
}