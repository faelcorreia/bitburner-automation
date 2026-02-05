import { Network } from "core/network";
import { Utils } from "lib/utils";

export class Autocrack {
    /** @param {NS} ns  */
    constructor(ns) {
        this.ns = ns;
        this.utils = new Utils(ns);
        this.network = new Network(ns);
    }
    /**
     * Automatically crack servers on network
     */
    start() {
        let programs = this.utils.getPrograms();
        let servers = this.network.getServers();
        let backdoorNotInstalled = new Set();
        let notRooted = new Set();
        let rooted = new Set();
        let totalOpenedPorts = 0;
        for (let server of servers) {
            let nsServer = this.ns.getServer(server.name);
            if (server.name === "home" || nsServer.purchasedByPlayer) {
                continue;
            }
            let requiredPorts = nsServer.numOpenPortsRequired;
            let openedPorts = nsServer.openPortCount;
            if (!nsServer.sshPortOpen && programs.brutessh.present) {
                this.ns.brutessh(server.name);
                openedPorts++;
            }
            if (!nsServer.ftpPortOpen && programs.ftpcrack.present) {
                this.ns.ftpcrack(server.name);
                openedPorts++;
            }
            if (!nsServer.smtpPortOpen && programs.relaysmtp.present) {
                this.ns.relaysmtp(server.name);
                openedPorts++;
            }
            if (!nsServer.httpPortOpen && programs.httpworm.present) {
                this.ns.httpworm(server.name);
                openedPorts++;
            }
            if (!nsServer.sqlPortOpen && programs.sqlinject.present) {
                this.ns.sqlinject(server.name);
                openedPorts++;
            }
            totalOpenedPorts += openedPorts;
            if (!this.ns.hasRootAccess(server.name)) {
                if (openedPorts >= requiredPorts) {
                    this.ns.nuke(server.name);
                    rooted.add(server.name);
                } else {
                    notRooted.add(server.name);
                }
            }
            else {
                let backdoorInstalled = this.ns.getServer(server.name).backdoorInstalled;
                if (!backdoorInstalled) {
                    backdoorNotInstalled.add(server.name);
                }
            }
        }
        rooted = Array.from(rooted);
        backdoorNotInstalled = Array.from(backdoorNotInstalled);
        notRooted = Array.from(notRooted);

        if (rooted.length > 0) {
            this.ns.tprint("Total of " + rooted.length + " servers rooted in this run")
        }
        if (notRooted.length > 0) {
            this.ns.tprint("Total of " + notRooted.length + " servers not possible to root")
        }
        if (backdoorNotInstalled.length > 0) {
            this.ns.tprint("Total of " + backdoorNotInstalled.length + " servers without backdoor installed")
        }
    }
}