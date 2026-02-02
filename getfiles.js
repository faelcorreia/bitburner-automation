// File: getfiles.js

import { Utils } from "lib/utils";

/** @param {NS} ns */
export async function main(ns) {
    let utils = new Utils(ns);
    let servers = utils.getServers();
    for (let server in servers) {
        let files = ns.ls(server);
        let filteredFiles = [];
        for (let j = 0; j < files.length; j++) {
            let file = files[j];
            if (!file.endsWith(".js") && !file.endsWith(".exe")) {
                filteredFiles.push(file);
            }
        }
        if (filteredFiles.length > 0) {
            ns.tprint("\n");
            ns.tprint(server + "\n");
            for (let i = 0; i < filteredFiles.length; i++) {
                ns.tprint("- " + filteredFiles[i]);
            }
        }
    }
}