// File: servers.js

import { Network } from "core/network";
import { UI } from "lib/ui";
import { Utils } from "lib/utils"
import "vendor/figlet"
import { Figlet } from "vendor/figlet";

const HEADER = ["SERVER", "ROOTED", "HACKABLE", "HACKING", "H/W/G", "MONEY %", "MONEY MAX", "SEC %", "SEC MIN", "RAM", "CORES", "WEAKEN"];
const LOOP_DELAY = 500;
const BANNER = "\n" + Figlet.write("SERVERS", "ansishadow");
const FLAGS = [
    ["type", "target"],
    ["loop", false],
    ["sort", -1]
];

/** @param {NS} ns  */
function isSelectedType(serverName, type, ns) {
    let selected = null;
    switch (type) {
        case "target":
            selected = ns.hasRootAccess(serverName) && ns.getServerMaxMoney(serverName) > 0 && ns.getServerRequiredHackingLevel(serverName) <= ns.getHackingLevel();
            break;
        case "rooted":
            selected = ns.hasRootAccess(serverName);
            break;
        case "usable":
            selected = ns.getServer(serverName).purchasedByPlayer || (ns.hasRootAccess(serverName) && ns.getServerMaxRam(serverName) > 0);
            break;
        case "purchased":
            selected = ns.getServer(serverName).purchasedByPlayer;
            break;
        case "all":
            selected = true;
            break;
        default:
            selected = false;
            break;
    }
    return selected;
}


/** @param {NS} ns */
export async function main(ns) {
    let utils = new Utils(ns);
    let network = new Network(ns);
    utils.killOthers();
    let cmd = ns.flags([
        ["type", "target"],
        ["loop", false],
        ["sort", -1]
    ]);
    let type = cmd.type;
    let loop = cmd.loop;
    let sort = cmd.sort;
    while (true) {
        ns.tprint(BANNER);
        let tableData = [HEADER];
        let servers = network.getServers();
        let beingHacked = {};
        let reverseScripts = {};
        let scripts = network.scripts;
        reverseScripts[scripts.hwgwHack.path] = "hwgwHack";
        reverseScripts[scripts.hwgwWeaken.path] = "hwgwWeaken";
        reverseScripts[scripts.hwgwGrow.path] = "hwgwGrow";
        reverseScripts[scripts.self.path] = "self";
        for (let server of servers) {
            if (isSelectedType(server.name, "rooted", ns)) {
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
                                    hwgwHack: 0,
                                    hwgwWeaken: 0,
                                    hwgwGrow: 0,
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
            if (isSelectedType(server.name, type, ns)) {
                let maxMoney = ns.getServerMaxMoney(server.name);
                let moneyAvailable = ns.getServerMoneyAvailable(server.name);
                let securityLevel = ns.getServerSecurityLevel(server.name);
                let minSecurityLevel = ns.getServerMinSecurityLevel(server.name);
                let maxRam = ns.getServerMaxRam(server.name);
                let weakenTime = ns.getWeakenTime(server.name);
                let hackable = ns.getServerRequiredHackingLevel(server.name) <= ns.getHackingLevel();
                let threads = "N/A";
                if (Object.hasOwn(beingHacked, server.name)) {
                    threads = (beingHacked[server.name].threads.hack + beingHacked[server.name].threads.hwgwHack) + "/" +
                        (beingHacked[server.name].threads.weaken + beingHacked[server.name].threads.hwgwWeaken) + "/" +
                        (beingHacked[server.name].threads.grow + beingHacked[server.name].threads.hwgwGrow);
                }

                let serverData = [
                    server.name,
                    ns.hasRootAccess(server.name) ? "YES" : "NO",
                    hackable ? "YES" : "NO",
                    Object.hasOwn(beingHacked, server.name) ? "YES" : "NO",
                    threads,
                    ns.formatPercent(moneyAvailable / maxMoney || 0, 2),
                    ns.formatNumber(maxMoney, 4),
                    ns.formatPercent(securityLevel / minSecurityLevel, 2),
                    ns.formatNumber(minSecurityLevel, 4),
                    ns.formatRam(maxRam, 0),
                    ns.getServer(server.name).cpuCores,
                    utils.millisecondsToTimeString(weakenTime),
                    maxMoney,
                ];
                tableData.push(serverData);
            }
        }
        if (tableData.length > 1) {
            let sortIndex = sort > -1 ? sort : tableData[1].length - 1;
            tableData = utils.sortTableByColumn(tableData, sortIndex, false); // Sort by MONEY MAX ascending
            let markdownTable = UI.generateMarkdownTable(tableData);
            ns.tprint("\n" + markdownTable);
        }
        if (!loop) {
            break;
        }
        await ns.sleep(LOOP_DELAY);
    }
}

export function autocomplete(data, args) {
    let types = ["target", "rooted", "usable", "purchased", "all"];
    if (args[args.length - 1] == "--type" || (args[args.length - 2] == "--type" && !types.includes(args[args.length - 1])))
        return types;
    return FLAGS.map(x => "--" + x[0]);
}