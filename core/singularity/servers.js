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
        let serversToBackdoor = [];
        for (let server of servers) {
            // Ignore home
            if (server.name == "home")
                continue;
            // Ignore purchased servers
            if (this.ns.getServer(server.name).purchasedByPlayer)
                continue;
            // Ignore w0r1d d43m0n to prevent forced BitNode change
            if (server.name == "w0r1d_d43m0n")
                continue;
            // Ignore servers without root access
            if (!this.ns.hasRootAccess(server.name))
                continue;
            // Ignore servers with backdoor installed
            if (this.ns.getServer(server.name).backdoorInstalled)
                continue;
            // Ignore servers with high required hacking level
            if (this.ns.getHackingLevel() < this.ns.getServerRequiredHackingLevel(server.name))
                continue;
            serversToBackdoor.push(server);
        }
        serversToBackdoor.sort((a, b) => this.ns.getServerRequiredHackingLevel(a.name) - this.ns.getServerRequiredHackingLevel(b.name));
        for (let server of serversToBackdoor) {
            let path = server.path;
            this.connect(path);
            this.ns.tprint("Installing backdoor on " + server.name);
            await this.ns.singularity.installBackdoor();
        }
        this.connectToHome();
    }
}