// File: servers.js

import { Utils } from "lib/utils.js"

const BANNER = `
███████╗███████╗██████╗ ██╗   ██╗███████╗██████╗ ███████╗
██╔════╝██╔════╝██╔══██╗██║   ██║██╔════╝██╔══██╗██╔════╝
███████╗█████╗  ██████╔╝██║   ██║█████╗  ██████╔╝███████╗
╚════██║██╔══╝  ██╔══██╗╚██╗ ██╔╝██╔══╝  ██╔══██╗╚════██║
███████║███████╗██║  ██║ ╚████╔╝ ███████╗██║  ██║███████║
╚══════╝╚══════╝╚═╝  ╚═╝  ╚═══╝  ╚══════╝╚═╝  ╚═╝╚══════╝
`;

const HEADER = ["SERVER", "ROOTED", "HACKABLE", "HACKING", "H/W/G", "H/W/G %", "MONEY %", "MONEY MAX", "SEC %", "SEC MIN", "RAM", "WEAKEN"];
const LOOP_DELAY = 500;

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
        ["loop", false]
    ]);
    let type = cmd.type;
    let loop = cmd.loop;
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

        for (let server in servers) {
            if (isSelectedType(server, type, purchasedServers, ns)) {
                let maxMoney = ns.getServerMaxMoney(server);
                let moneyAvailable = ns.getServerMoneyAvailable(server);
                let securityLevel = ns.getServerSecurityLevel(server);
                let minSecurityLevel = ns.getServerMinSecurityLevel(server);
                let maxRam = ns.getServerMaxRam(server);
                let weakenTime = ns.getWeakenTime(server);
                let hackable = ns.getServerRequiredHackingLevel(server) <= ns.getHackingLevel();
                let threads = "N/A";
                let threadsPercent = "N/A";
                if (Object.hasOwn(beingHacked, server)) {
                    threads = (beingHacked[server].threads.hack + beingHacked[server].threads.hwgwHack) + "/" +
                        (beingHacked[server].threads.weaken + beingHacked[server].threads.hwgwWeaken) + "/" +
                        (beingHacked[server].threads.grow + beingHacked[server].threads.hwgwGrow);
                    threadsPercent = Math.round((beingHacked[server].threads.hack + beingHacked[server].threads.hwgwHack) / beingHacked[server].threads.total * 100) + "/" +
                        Math.round((beingHacked[server].threads.weaken + beingHacked[server].threads.hwgwWeaken) / beingHacked[server].threads.total * 100) + "/" +
                        Math.round((beingHacked[server].threads.grow + beingHacked[server].threads.hwgwGrow) / beingHacked[server].threads.total * 100);
                }

                let serverData = [
                    server,
                    ns.hasRootAccess(server) ? "YES" : "NO",
                    hackable ? "YES" : "NO",
                    Object.hasOwn(beingHacked, server) ? "YES" : "NO",
                    threads,
                    threadsPercent,
                    ns.formatPercent(moneyAvailable / maxMoney || 0, 2),
                    ns.formatNumber(maxMoney, 4),
                    ns.formatPercent(securityLevel / minSecurityLevel, 2),
                    ns.formatNumber(minSecurityLevel, 4),
                    ns.formatRam(maxRam, 0),
                    utils.millisecondsToTimeString(weakenTime),
                    maxMoney,
                ];
                tableData.push(serverData);
            }
        }
        tableData = utils.sortTableByColumn(tableData, tableData[1].length - 1, false); // Sort by MONEY MAX ascending
        let markdownTable = utils.generateMarkdownTable(tableData);
        ns.tprint("\n" + markdownTable);

        if (!loop) {
            break;
        }
        await ns.sleep(LOOP_DELAY);
        ns.ui.clearTerminal();
    }
}