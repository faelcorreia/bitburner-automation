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

var NS = null;
const HEADER = ["SERVER", "ROOTED", "HACKABLE", "HACKING", "H/W/G", "H/W/G %", "MONEY %", "MONEY MAX", "SEC %", "SEC MIN", "RAM", "WEAKEN"];
const DEFAULT_BACKGROUND_DELAY = 500;

function isSelectedType(server, type, purchasedServers) {
    var ns = NS;
    var selected = null;
    switch (type) {
        case "target":
            selected = ns.hasRootAccess(server) && ns.getServerMaxMoney(server) > 0 && ns.getServerRequiredHackingLevel(server) <= ns.getHackingLevel();
            break;
        case "rooted":
            selected = ns.hasRootAccess(server);
            break;
        case "usable":
            selected = purchasedServers.indexOf(server) > -1 || ns.hasRootAccess(server) && ns.getServerMaxRam(server) > 0;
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
    var utils = new Utils(ns);

    utils.killOthers();
    NS = ns;
    var cmd = ns.flags([
        ["type", "target"],
        ["loop", false]
    ]);
    var type = cmd.type;
    var loop = cmd.loop;
    var backgroundDelay = DEFAULT_BACKGROUND_DELAY;
    while (true) {
        ns.tprint(BANNER);
        var tableData = [HEADER];
        var purchasedServers = ns.getPurchasedServers();
        var servers = utils.getServers();
        var beingHacked = {};
        var scripts = {};
        let hackingScripts = utils.getHackingScripts();
        scripts[hackingScripts.hack.path] = "hack";
        scripts[hackingScripts.hwgwHack.path] = "hwgwHack";
        scripts[hackingScripts.weaken.path] = "weaken";
        scripts[hackingScripts.hwgwWeaken.path] = "hwgwWeaken";
        scripts[hackingScripts.grow.path] = "grow";
        scripts[hackingScripts.hwgwGrow.path] = "hwgwGrow";
        scripts[hackingScripts.self.path] = "self";
        for (var server in servers) {
            if (isSelectedType(server, "rooted", purchasedServers)) {
                var processList = ns.ps(server);
                for (var j = 0; j < processList.length; j++) {
                    var process = processList[j];
                    if (Object.hasOwn(scripts, process.filename)) {
                        var target = process.args[1];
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
                        var targetThreads = beingHacked[target].threads;
                        targetThreads[scripts[process.filename]] += process.threads;
                        targetThreads.total += process.threads
                    }
                }
            }
        }

        for (var server in servers) {
            if (isSelectedType(server, type, purchasedServers)) {
                var maxMoney = ns.getServerMaxMoney(server);
                var moneyAvailable = ns.getServerMoneyAvailable(server);
                var securityLevel = ns.getServerSecurityLevel(server);
                var minSecurityLevel = ns.getServerMinSecurityLevel(server);
                var maxRam = ns.getServerMaxRam(server);
                var weakenTime = ns.getWeakenTime(server);
                var hackable = ns.getServerRequiredHackingLevel(server) <= ns.getHackingLevel();
                var threads = "N/A";
                var threadsPercent = "N/A";
                if (Object.hasOwn(beingHacked, server)) {
                    threads = (beingHacked[server].threads.hack + beingHacked[server].threads.hwgwHack) + "/" +
                        (beingHacked[server].threads.weaken + beingHacked[server].threads.hwgwWeaken) + "/" +
                        (beingHacked[server].threads.grow + beingHacked[server].threads.hwgwGrow);
                    threadsPercent = Math.round((beingHacked[server].threads.hack + beingHacked[server].threads.hwgwHack) / beingHacked[server].threads.total * 100) + "/" +
                        Math.round((beingHacked[server].threads.weaken + beingHacked[server].threads.hwgwWeaken) / beingHacked[server].threads.total * 100) + "/" +
                        Math.round((beingHacked[server].threads.grow + beingHacked[server].threads.hwgwGrow) / beingHacked[server].threads.total * 100);
                }

                var serverData = [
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
        var markdownTable = utils.generateMarkdownTable(tableData);
        ns.tprint("\n" + markdownTable);
        if (!loop) {
            break;
        }
        await ns.sleep(backgroundDelay);
        ns.ui.clearTerminal();
    }
}