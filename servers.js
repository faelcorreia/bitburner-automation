import { Network } from "core/network";
import { UI } from "lib/ui";
import { Utils } from "lib/utils"
import * as Config from "config/config"

const FLAGS = [
    ["loop", false]
];

/** @param {NS} ns */
export async function main(ns) {
    const header = ["SERVER", "RAM", "CPU", "BACKDOOR"];
    let utils = new Utils(ns);
    let network = new Network(ns);
    utils.killOthers();
    let cmd = ns.flags(FLAGS);

    while (true) {
        let tableData = [header];
        let servers = network.getServers();
        let totalRAM = 0;
        let totalCores = 0;
        for (let server of servers) {
            if (network.canBeUsed(server)) {
                // Get info
                let maxRam = ns.getServerMaxRam(server.name);
                let cpuCores = ns.getServer(server.name).cpuCores;
                let backdoorInstalled = ns.getServer(server.name).backdoorInstalled;
                totalRAM += maxRam;
                totalCores += cpuCores;

                // Save server data
                let serverData = [
                    UI.styleText(server.name, { color: "cyan", bold: true }),
                    ns.formatRam(maxRam, 0),
                    cpuCores,
                    backdoorInstalled ? "YES" : "NO",
                    maxRam
                ];
                tableData.push(serverData);
            }
        }
        tableData.push([
            "",
            UI.styleText(ns.formatRam(totalRAM, 0), { bold: true }),
            UI.styleText(totalCores, { bold: true }),
            "",
            Number.POSITIVE_INFINITY
        ])
        if (tableData.length > 1) {
            tableData = utils.sortTableByColumn(tableData, 0, (a, b) => a.localeCompare(b));
            tableData = utils.sortTableByColumn(tableData, tableData[1].length - 1, (a, b) => a - b);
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

export function autocomplete() {
    return FLAGS.map(x => "--" + x[0]);
}