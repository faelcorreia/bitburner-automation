// File: paths.js

import { Utils } from "lib/utils";
import { UI } from "lib/ui"

/** @param {NS} ns */
export async function main(ns) {
    let utils = new Utils(ns);
    let servers = utils.getServers();
    let cmd = ns.flags([
        ["server", null]
    ]);
    let cmdServer = cmd.server;
    let keys = Object.keys(servers);
    keys.sort();
    for (let i in keys) {
        let serverName = keys[i];
        let server = servers[serverName];
        ns.tprint(UI.styleText(serverName, { bold: true }) + "\n");
        ns.tprint(server.path.join(UI.styleText(" -> ", { bold: true })));
        if (serverName == cmdServer) {
            navigator.clipboard.writeText("connect " + server.path.slice(1, server.path.length).join("; connect "));
        }

        ns.tprint("\n")
    }
}

export function autocomplete(data, args) {
    if (args.includes("--server")) {
        return data.servers;
    }

    return ["--server"];
}