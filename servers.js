// File: servers.js

import { Utils } from "lib/utils"
import "vendor/figlet"
import { Figlet } from "vendor/figlet";

const HEADER = ["SERVER", "ROOTED", "HACKABLE", "HACKING", "H/W/G", "MONEY %", "MONEY MAX", "SEC %", "SEC MIN", "RAM", "CORES", "WEAKEN"];
const LOOP_DELAY = 500;
const BANNER = "\n" + Figlet.write("SERVERS", "ansishadow");

function isSelectedType(server, type, purchasedServers, ns) {
    let selected = null;
    switch (type) {
        case "target":
            selected = ns.hasRootAccess(server) && ns.getServerMaxMoney(server) > 0 && ns.getServerRequiredHackingLevel(server) <= ns.getHackingLevel();
            break;
        case "rooted":
            selected = ns.hasRootAccess(server);
            break;
        case "usable":
            selected = purchasedServers.indexOf(server) > -1 || (ns.hasRootAccess(server) && ns.getServerMaxRam(server) > 0);
            break;
        case "purchased":
            selected = purchasedServers.indexOf(server) > -1;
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
        let purchasedServers = ns.getPurchasedServers();
        let servers = utils.getServers();
        let beingHacked = {};
        let scripts = {};
        let hackingScripts = utils.getHackingScripts();
        scripts[hackingScripts.loopHack.path] = "hack";
        scripts[hackingScripts.hwgwHack.path] = "hwgwHack";
        scripts[hackingScripts.loopWeaken.path] = "weaken";
        scripts[hackingScripts.hwgwWeaken.path] = "hwgwWeaken";
        scripts[hackingScripts.loopGrow.path] = "grow";
        scripts[hackingScripts.hwgwGrow.path] = "hwgwGrow";
        scripts[hackingScripts.self.path] = "self";
        for (let server in servers) {
            if (isSelectedType(server, "rooted", purchasedServers, ns)) {
                let processList = ns.ps(server);
                for (let j = 0; j < processList.length; j++) {
                    let process = processList[j];
                    if (Object.hasOwn(scripts, process.filename)) {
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
                        targetThreads[scripts[process.filename]] += process.threads;
                        targetThreads.total += process.threads
                    }
                }
            }
        }

        for (let serverName in servers) {
            if (isSelectedType(serverName, type, purchasedServers, ns)) {
                let maxMoney = ns.getServerMaxMoney(serverName);
                let moneyAvailable = ns.getServerMoneyAvailable(serverName);
                let securityLevel = ns.getServerSecurityLevel(serverName);
                let minSecurityLevel = ns.getServerMinSecurityLevel(serverName);
                let maxRam = ns.getServerMaxRam(serverName);
                let weakenTime = ns.getWeakenTime(serverName);
                let hackable = ns.getServerRequiredHackingLevel(serverName) <= ns.getHackingLevel();
                let threads = "N/A";
                if (Object.hasOwn(beingHacked, serverName)) {
                    threads = (beingHacked[serverName].threads.hack + beingHacked[serverName].threads.hwgwHack) + "/" +
                        (beingHacked[serverName].threads.weaken + beingHacked[serverName].threads.hwgwWeaken) + "/" +
                        (beingHacked[serverName].threads.grow + beingHacked[serverName].threads.hwgwGrow);
                }

                let serverData = [
                    serverName,
                    ns.hasRootAccess(serverName) ? "YES" : "NO",
                    hackable ? "YES" : "NO",
                    Object.hasOwn(beingHacked, serverName) ? "YES" : "NO",
                    threads,
                    ns.formatPercent(moneyAvailable / maxMoney || 0, 2),
                    ns.formatNumber(maxMoney, 4),
                    ns.formatPercent(securityLevel / minSecurityLevel, 2),
                    ns.formatNumber(minSecurityLevel, 4),
                    ns.formatRam(maxRam, 0),
                    ns.getServer(serverName).cpuCores,
                    utils.millisecondsToTimeString(weakenTime),
                    maxMoney,
                ];
                tableData.push(serverData);
            }
        }
        if (tableData.length > 1) {
            let sortIndex = sort > -1 ? sort : tableData[1].length - 1;
            tableData = utils.sortTableByColumn(tableData, sortIndex, false); // Sort by MONEY MAX ascending
            let markdownTable = utils.generateMarkdownTable(tableData);
            ns.tprint("\n" + markdownTable);
        }
        if (!loop) {
            break;
        }
        await ns.sleep(LOOP_DELAY);
    }
}