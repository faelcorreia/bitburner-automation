// File: paths.js

import { Network } from "core/network";
import { UI } from "lib/ui"

/** @param {NS} ns */
export async function main(ns) {
    let network = new Network(ns);
    let servers = network.getServers();
    let cmd = ns.flags([
        ["server", null]
    ]);
    let cmdServer = cmd.server;
    servers.sort((a, b) => a.name.localeCompare(b.name));
    for (let server of servers) {
        ns.tprint(UI.styleText(server.name, { bold: true }) + "\n");
        ns.tprint(server.path.join(UI.styleText(" -> ", { bold: true })));
        if (server.name == cmdServer) {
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