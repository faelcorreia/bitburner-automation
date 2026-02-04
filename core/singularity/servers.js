import { Network } from "core/network";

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

    /** Install backdoor on all root servers without backdoor installed */
    async backdoorServers() {
        this.connectToHome();
        let servers = this.network.getServers();
        for (let serverName in servers) {
            // Ignore home
            if (serverName == "home")
                continue;
            // Ignore purchased servers
            if (this.ns.getServer(serverName).purchasedByPlayer)
                continue;
            // Ignore w0r1d d43m0n to prevent forced BitNode change
            if (serverName == "w0r1d_d43m0n")
                continue;
            // Ignore servers without root access
            if (!this.ns.hasRootAccess(serverName))
                continue;
            // Ignore servers with backdoor installed
            if (this.ns.getServer(serverName).backdoorInstalled)
                continue;
            // Ignore servers with high required hacking level
            if (this.ns.getHackingLevel() < this.ns.getServerRequiredHackingLevel(serverName))
                continue;
            let path = servers[serverName].path;
            this.connect(path);
            this.ns.tprint("Installing backdoor on " + serverName);
            await this.ns.singularity.installBackdoor();
        }
        this.connectToHome();
    }
}