// File: paths.js

import { Utils } from "lib/utils";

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
    keys.sort((a, b) => servers[a].path.length - servers[b].path.length);
    for (let i in keys) {
        let serverName = keys[i];
        let server = servers[serverName];
        ns.tprint("Server name: " + serverName + "\n");
        ns.tprint("Path: " + server.path.join(" -> "));
        if (serverName == cmdServer) {
            navigator.clipboard.writeText("connect " + server.path.slice(1, server.path.length).join("; connect "));
        }

        ns.tprint("\n")
    }
}