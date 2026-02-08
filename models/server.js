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
            reserved = 64; // Leave 64 GB on Home
        }
        let freeRAM = this.ns.getServerMaxRam(this.name) - ((this.ns.getServerUsedRam(this.name) + reserved));
        freeRAM = Math.max(freeRAM, 0)
        return freeRAM;
    }
}