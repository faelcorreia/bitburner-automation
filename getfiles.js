// File: getfiles.js

import { Utils } from "lib/utils";

/** @param {NS} ns */
export async function main(ns) {
    var utils = new Utils(ns);
    var servers = utils.getServers();
    let cmd = ns.flags([
        ["server", "foodnstuff"]
    ]);
    var cmdServer = cmd.server;
    for (var server in servers) {
        var files = ns.ls(server);
        ns.tprint(server + "\n");
        if (server == cmdServer) {
            ns.tprint(servers[server].path)
            navigator.clipboard.writeText("connect " + servers[server].path.slice(1, servers[server].path.length).join("; connect "));
        }
        for (var j = 0; j < files.length; j++) {
            var file = files[j];
            if (!file.endsWith(".js") && !file.endsWith(".exe")) {
                ns.tprint("- " + file)
            }
        }
        ns.tprint("\n")
    }
}