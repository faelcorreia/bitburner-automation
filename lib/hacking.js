// File: hacking.js

import { Analysis } from "lib/analysis";
import { Utils } from "./utils";

const DEFAULT_STRATEGY = "loop";

export class Hacking {
    /**
     * @param {NS} ns 
     * @param {Function} printMethod 
     */
    constructor(ns, printMethod) {
        this.ns = ns;
        this.utils = new Utils(ns);
        this.print = printMethod;
        this.analysis = new Analysis(ns);
    }

    /**
     * Thread calculation for loop strategy using desired ratios
     * @param {string} target
     * @param {number} definedRam  
     * @returns {number[]}
     */
    #calculateLoopThreads(target, definedRam) {
        var hackScriptRam = this.utils.getHackingScripts().hack.ram;
        var weakenScriptRam = this.utils.getHackingScripts().weaken.ram;
        var growScriptRam = this.utils.getHackingScripts().grow.ram;

        if (definedRam < Math.min(hackScriptRam, weakenScriptRam, growScriptRam)) {
            return null;
        }

        var result = this.analysis.executeAnalysis(definedRam, hackScriptRam, weakenScriptRam, growScriptRam, target);

        return result.threads;
    }

    /**
     * Thread calculation for maximum use of RAM
     * @param {string} script
     * @param {number} definedRam 
     * @returns {number}
     */
    #calculateMaximumThreads(script, definedRam) {
        var scriptRam = this.utils.getHackingScripts()[script].ram;

        if (definedRam < scriptRam) {
            return null;
        }
        var threads = Math.floor(definedRam / scriptRam);
        return threads;
    }

    /**
     * Starts loop strategy
     * @param {object} usableServers
     */
    #startLoopStrategy(usableServers) {
        for (var serverName in usableServers) {
            var server = usableServers[serverName];
            var definedRam = server.availableRam / server.targets.length;
            for (var j = 0; j < server.targets.length; j++) {
                var target = server.targets[j];
                var threads = this.#calculateLoopThreads(target, definedRam);
                if (threads != null) {
                    if (threads.hack > 0) this.ns.exec(this.utils.getHackingScripts().hack.path, server.name, threads.hack, target);
                    if (threads.weaken > 0) this.ns.exec(this.utils.getHackingScripts().weaken.path, server.name, threads.weaken, target);
                    if (threads.grow > 0) this.ns.exec(this.utils.getHackingScripts().grow.path, server.name, threads.grow, target);
                }
            }
        }
    }

    /**
     * Starts self-contained strategy
     * @param {object[]} usableServers 
     */
    #startSelfContainedStrategy(usableServers) {
        for (var serverName in usableServers) {
            var server = usableServers[serverName];
            var definedRam = server.availableRam / server.targets.length;
            for (var j = 0; j < server.targets.length; j++) {
                var target = server.targets[j];
                var threads = this.#calculateMaximumThreads("self", definedRam);
                if (threads != null) {
                    threads = threads < 1 ? 1 : threads;
                    this.ns.exec(this.utils.getHackingScripts().self.path, server.name, threads, target.name);
                }
            }
        }
    }

    /**
     * Starts share strategy
     * @param {object[]} usableServers 
     */
    #startShareStrategy(usableServers) {
        for (var i = 0; i < usableServers.length; i++) {
            var server = usableServers[i];
            var threads = this.#calculateMaximumThreads("share", definedRam);
            if (threads != null) {
                this.ns.exec(this.utils.getHackingScripts().share.path, server.name, threads);
            }
        }
    }

    /**
     * Deploy hacking to usable servers
     * @param {string} strategy
     */
    deployHacking(strategy = DEFAULT_STRATEGY) {
        // Get servers
        var servers = this.utils.getServers();

        var usableServers = {};
        // Determine which servers have available RAM
        for (var server in servers) {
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
        var usableServersSorted = Object.keys(usableServers);
        usableServersSorted.sort((a, b) => b.availableRam - a.availableRam);

        // Determine which servers can be hacked
        var targets = {};
        for (var server in servers) {
            if (this.utils.isServerHackable(server)) {
                targets[server] = {
                    name: server,
                    servers: []
                };
            }
        }
        var targetsSorted = Object.keys(targets);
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
        if (strategy === "loop") {
            this.print("Starting execution of Loop Strategy on " + usableServersSorted.length + " hosts with " + targetsSorted.length + " targets");
            this.#startLoopStrategy(usableServers);
        } else if (strategy === "self") {
            this.print("Starting execution of Self Contained Strategy on " + usableServersSorted.length + " hosts with " + targetsSorted.length + " targets");
            this.#startSelfContainedStrategy(usableServers);
        } else if (strategy === "share") {
            this.print("Starting execution of Share Strategy on " + usableServersSorted.length + " hosts");
            this.#startShareStrategy(usableServers);
        }
    }

    /**
     * Automatically crack servers on network
     */
    autoCrack() {
        var programs = this.utils.getPrograms();
        var servers = this.utils.getServers();
        var purchasedServers = this.ns.getPurchasedServers();
        var backdoorNotInstalled = new Set();
        var notRooted = new Set();
        var rooted = new Set();
        var totalOpenedPorts = 0;
        for (var server in servers) {
            if (purchasedServers.indexOf(server) > -1) {
                continue;
            }
            var requiredPorts = this.ns.getServer(server).numOpenPortsRequired;
            var openedPorts = this.ns.getServer(server).openPortCount;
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
                var backdoorInstalled = this.ns.getServer(server).backdoorInstalled;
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