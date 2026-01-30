// File: getfiles.js

import { Utils } from "lib/utils";

/** @param {NS} ns */
export async function main(ns) {
    let  utils = new Utils(ns);
    let servers = utils.getServers();
    let cmd = ns.flags([
        ["server", "foodnstuff"]
    ]);
    let cmdServer = cmd.server;
    for (let server in servers) {
        let files = ns.ls(server);
        ns.tprint(server + "\n");
        if (server == cmdServer) {
            ns.tprint(servers[server].path)
            navigator.clipboard.writeText("connect " + servers[server].path.slice(1, servers[server].path.length).join("; connect "));
        }
        for (let j = 0; j < files.length; j++) {
            let file = files[j];
            if (!file.endsWith(".js") && !file.endsWith(".exe")) {
                ns.tprint("- " + file)
            }
        }
        ns.tprint("\n")
    }
}