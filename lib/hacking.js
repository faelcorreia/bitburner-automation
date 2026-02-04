// File: hacking.js

import { Utils } from "./utils";

const DEFAULT_STRATEGY = "self";

export class Hacking {
    /**
     * @param {NS} ns 
     * @param {Function} printMethod 
     */
    constructor(ns, printMethod) {
        this.ns = ns;
        this.utils = new Utils(ns);
        this.print = printMethod;
    }

    /**
     * Thread calculation for maximum use of RAM
     * @param {string} script
     * @param {number} definedRam 
     * @returns {number}
     */
    #calculateMaximumThreads(script, definedRam) {
        let scriptRam = this.utils.getHackingScripts()[script].ram;

        if (definedRam < scriptRam) {
            return null;
        }
        let threads = Math.floor(definedRam / scriptRam);
        return threads;
    }

    /**
     * Starts self-contained strategy
     * @param {object[]} usableServers 
     */
    #startSelfContainedStrategy(usableServers) {
        for (let serverName in usableServers) {
            let server = usableServers[serverName];
            let definedRam = server.availableRam / server.targets.length;
            for (let j = 0; j < server.targets.length; j++) {
                let target = server.targets[j];
                let threads = this.#calculateMaximumThreads("self", definedRam);
                if (threads != null) {
                    threads = threads < 1 ? 1 : threads;
                    this.ns.exec(this.utils.getHackingScripts().self.path, server.name, threads, "--target", target.name);
                }
            }
        }
    }

    /**
     * Starts shareRam strategy
     * @param {object[]} usableServers 
     */
    #startShareRamStrategy(usableServers) {
        for (let i = 0; i < usableServers.length; i++) {
            let server = usableServers[i];
            let threads = this.#calculateMaximumThreads("shareRam", definedRam);
            if (threads != null) {
                this.ns.exec(this.utils.getHackingScripts().shareRam.path, server.name, threads);
            }
        }
    }

    /**
     * Deploy hacking to usable servers
     * @param {string} strategy
     */
    deployHacking(strategy = DEFAULT_STRATEGY) {
        // Get servers
        let servers = this.utils.getServers();

        let usableServers = {};
        // Determine which servers have available RAM
        for (let server in servers) {
            this.utils.killHackingScripts(server);
            if (this.utils.isServerUsable(server, strategy)) {
                this.utils.copyScriptsToServer(server);
                usableServers[server] = {
                    name: server,
                    availableRam: this.utils.getAvailableRam(server),
                    targets: []
                };
            }
        }
        let usableServersSorted = Object.keys(usableServers);
        usableServersSorted.sort((a, b) => b.availableRam - a.availableRam);

        // Determine which servers can be hacked
        let targets = {};
        for (let server in servers) {
            if (this.utils.isServerHackable(server)) {
                targets[server] = {
                    name: server,
                    servers: []
                };
            }
        }
        let targetsSorted = Object.keys(targets);
        targetsSorted.sort((a, b) => this.ns.getServerMaxMoney(b) - this.ns.getServerMaxMoney(a))

        targetsSorted.sort((targetA, targetB) => {
            if (this.ns.getServerRequiredHackingLevel(targetA) < this.ns.getHackingLevel() / 2.) {
                if (this.ns.getServerRequiredHackingLevel(targetB) < this.ns.getHackingLevel() / 2.) {
                    return this.ns.getServerRequiredHackingLevel(targetB) - this.ns.getServerRequiredHackingLevel(targetA);
                }
                return -1;
            }
            return this.ns.getServerRequiredHackingLevel(targetB) - this.ns.getServerRequiredHackingLevel(targetA);
        });

        this.utils.scheduleServers(usableServers, usableServersSorted, targets, targetsSorted, true);

        // Start strategy
        if (strategy === "self") {
            this.print("Starting execution of Self Contained Strategy on " + usableServersSorted.length + " hosts with " + targetsSorted.length + " targets");
            this.#startSelfContainedStrategy(usableServers);
        } else if (strategy === "shareRam") {
            this.print("Starting execution of Share Strategy on " + usableServersSorted.length + " hosts");
            this.#startShareRamStrategy(usableServers);
        }
    }

    /**
     * Automatically crack servers on network
     */
    autoCrack() {
        let programs = this.utils.getPrograms();
        let servers = this.utils.getServers();
        let purchasedServers = this.ns.getPurchasedServers();
        let backdoorNotInstalled = new Set();
        let notRooted = new Set();
        let rooted = new Set();
        let totalOpenedPorts = 0;
        for (let server in servers) {
            if (purchasedServers.indexOf(server) > -1) {
                continue;
            }
            let requiredPorts = this.ns.getServer(server).numOpenPortsRequired;
            let openedPorts = this.ns.getServer(server).openPortCount;
            if (!this.ns.getServer(server).sshPortOpen && programs.brutessh.present) {
                this.ns.brutessh(server);
                openedPorts++;
            }
            if (!this.ns.getServer(server).ftpPortOpen && programs.ftpcrack.present) {
                this.ns.ftpcrack(server);
                openedPorts++;
            }
            if (!this.ns.getServer(server).smtpPortOpen && programs.relaysmtp.present) {
                this.ns.relaysmtp(server);
                openedPorts++;
            }
            if (!this.ns.getServer(server).httpPortOpen && programs.httpworm.present) {
                this.ns.httpworm(server);
                openedPorts++;
            }
            if (!this.ns.getServer(server).sqlPortOpen && programs.sqlinject.present) {
                this.ns.sqlinject(server);
                openedPorts++;
            }
            totalOpenedPorts += openedPorts;
            if (!this.ns.hasRootAccess(server)) {
                if (openedPorts >= requiredPorts) {
                    this.ns.nuke(server);
                    rooted.add(server);
                } else {
                    notRooted.add(server);
                }
            }
            else {
                let backdoorInstalled = this.ns.getServer(server).backdoorInstalled;
                if (!backdoorInstalled) {
                    backdoorNotInstalled.add(server);
                }
            }
        }
        rooted = Array.from(rooted);
        backdoorNotInstalled = Array.from(backdoorNotInstalled);
        notRooted = Array.from(notRooted);

        if (rooted.length > 0) {
            this.print("Total of " + rooted.length + " servers rooted in this run")
        }
        if (notRooted.length > 0) {
            this.print("Total of " + notRooted.length + " servers not possible to root")
        }
        if (backdoorNotInstalled.length > 0) {
            this.print("Total of " + backdoorNotInstalled.length + " servers without backdoor installed")
        }
    }
}