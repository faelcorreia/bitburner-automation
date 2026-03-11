import { Network } from "core/network";

const MAIN_BACKDOOR_TARGETS = [
    "CSEC", "avmnite-02h", "I.I.I.I", "run4theh111z",
    "fulcrumassets", "megacorp", "ecorp", "b-and-a",
    "blade", "nwo", "clarkinc", "omnitek", "4sigma", "kuai-gong"
];

export class SingularityServers {
    /** @param {NS} ns */
    constructor(ns) {
        this.ns = ns;
        this.network = new Network(ns);
    }

    /** Connect directly to home */
    connectToHome() {
        this.ns.singularity.connect("home");
    }

    /**
     * Connects to a server
     * @param {string[]} path path to the server 
     */
    connect(path) {
        for (let i = 0; i < path.length; i++) {
            let serverName = path[i];
            this.ns.singularity.connect(serverName);
        }
    }

    /**
     * Checks if can backdoor server
     * @param {*} server 
     * @returns {boolean}
     */
    checkServer(server) {
        // Ignore home
        if (server.name == "home")
            return false;
        // Ignore purchased servers
        if (this.ns.getServer(server.name).purchasedByPlayer)
            return false;
        // Ignore w0r1d d43m0n to prevent forced BitNode change
        if (server.name == "w0r1d_d43m0n")
            return false;
        // Ignore servers without root access
        if (!this.ns.hasRootAccess(server.name))
            return false;
        // Ignore servers with backdoor installed
        if (this.ns.getServer(server.name).backdoorInstalled)
            return false;
        // Ignore servers with high required hacking level
        if (this.ns.getHackingLevel() < this.ns.getServerRequiredHackingLevel(server.name))
            return false;
        return true;
    }
    /** Install backdoor on all root servers without backdoor installed */
    async backdoorServers() {
        this.connectToHome();
        let servers = this.network.getServers();
        let serversToBackdoor = new Set();
        for (let server of servers) {
            if (this.checkServer(server))
                serversToBackdoor.add(server);
        }
        serversToBackdoor = Array.from(serversToBackdoor);
        serversToBackdoor.sort((a, b) => {
            let aIndex = 1000;
            let bIndex = 1000;
            if (MAIN_BACKDOOR_TARGETS.includes(a.name))
                aIndex = MAIN_BACKDOOR_TARGETS.indexOf(a.name);
            if (MAIN_BACKDOOR_TARGETS.includes(b.name))
                bIndex = MAIN_BACKDOOR_TARGETS.indexOf(b.name);
            return aIndex - bIndex;
        })
        for (let server of serversToBackdoor) {
            let path = server.path;
            this.connect(path);
            this.ns.tprint(`Installing backdoor on ${server.name}`);
            await this.ns.singularity.installBackdoor();
        }
        this.connectToHome();
    }
}