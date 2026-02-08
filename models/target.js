import { Server } from "models/server";
import * as Config from "config/config";

export class Target extends Server {
    /**
     * @param {Server} server 
     * */
    constructor(server) {
        super(server.ns, server.name, server.path);
        this.processed = false;
        this.params = null;
    }

    /**
     * Get efficiency of hacking the target in HWGW mode (money per thread per second)
     * @returns {number}
     */
    getEfficiency() {
        return (this.ns.hackAnalyze(this.name) * this.ns.getServerMaxMoney(this.name)) / (this.ns.getWeakenTime(this.name) + (2 * Config.HWGW_INTERVAL));
    }
}