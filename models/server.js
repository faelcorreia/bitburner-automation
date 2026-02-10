import * as Config from "config/config"

export class Server {
    /**
     * @param {NS} ns 
     * @param {string} serverName
     * @param {string[]} path
     */
    constructor(ns, serverName, path) {
        this.ns = ns;
        this.name = serverName;
        this.path = path;
    }

    /**
     * Get free RAM on the server
     * @returns {number}
     */
    getFreeRAM() {
        let reserved = 0.5;
        if (this.name === "home") {
            reserved = Config.RESERVED_HOME_RAM;
        }
        let freeRAM = this.ns.getServerMaxRam(this.name) - ((this.ns.getServerUsedRam(this.name) + reserved));
        freeRAM = Math.max(freeRAM, 0)
        return freeRAM;
    }
}