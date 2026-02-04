// File: files.js

import { Network } from "core/network";

/** @param {NS} ns */
export async function main(ns) {
    let network = new Network(ns);
    let servers = network.getServers();
    for (let server of servers) {
        let files = ns.ls(server.name);
        let filteredFiles = [];
        for (let j = 0; j < files.length; j++) {
            let file = files[j];
            if (!file.endsWith(".js") && !file.endsWith(".exe")) {
                filteredFiles.push(file);
            }
        }
        if (filteredFiles.length > 0) {
            ns.tprint("\n");
            ns.tprint(server.name + "\n");
            for (let i = 0; i < filteredFiles.length; i++) {
                ns.tprint("- " + filteredFiles[i]);
            }
        }
    }
}