// File: hacking.js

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
    }

    /**
     * Execute analysis on target
     * @param {number} availableRam
     * @param {number} hackScriptRam
     * @param {number} weakenScriptRam
     * @param {number} growScriptRam  
     * @param {string} target
     * @returns {object}
     */
    #executeAnalysis(availableRam, hackScriptRam, weakenScriptRam, growScriptRam, target) {
        let moneyAvailable = this.ns.getServerMoneyAvailable(target);
        let security = this.ns.getServerSecurityLevel(target);
        let maxMoney = this.ns.getServerMaxMoney(target);
        let minSecurity = this.ns.getServerMinSecurityLevel(target);

        let settings = {
            // Target name
            target: target,

            // Initial state and target values
            money: moneyAvailable,
            security: security,
            targetMoney: maxMoney,
            targetSecurity: minSecurity,

            // Concurrency Limit
            availableRam: availableRam,
            hackScriptRam: hackScriptRam,
            weakenScriptRam: weakenScriptRam,
            growScriptRam: growScriptRam,

        };

        let state = {
            threads: {
                hack: 0,
                weaken: 0,
                grow: 0
            }
        }

        const targetSec = (settings.security - settings.targetSecurity / (100 - settings.targetMoney));
        const targetMon = settings.money / settings.targetMoney;
        let percentWeaken =
            targetSec <= 0.1 ? 0.33 : 0.33 + (0.57 * (targetSec - 0.1)) / 0.9;
        let percentGrow = targetMon >= 0.9 ? 0.1 : 0.67 - (0.57 * targetMon) / 0.9;
        let percentHack = 0;

        percentWeaken = Math.max(Math.min(0.9, percentWeaken), 0.33);
        percentGrow = Math.max(Math.min(1 - percentWeaken, percentGrow), 0.1);
        percentHack = percentWeaken + percentGrow >= 1 ? 0 : 1 - percentWeaken - percentGrow;

        state.threads.hack = Math.floor((settings.availableRam / settings.hackScriptRam) * percentHack);
        state.threads.weaken = Math.floor((settings.availableRam / settings.weakenScriptRam) * percentWeaken);
        state.threads.grow = Math.floor((settings.availableRam / settings.growScriptRam) * percentGrow);

        return state;
    }

    /**
     * Thread calculation for loop strategy using desired ratios
     * @param {string} target
     * @param {number} definedRam  
     * @returns {number[]}
     */
    #calculateLoopThreads(target, definedRam) {
        let hackScriptRam = this.utils.getHackingScripts().loopHack.ram;
        let weakenScriptRam = this.utils.getHackingScripts().loopWeaken.ram;
        let growScriptRam = this.utils.getHackingScripts().loopGrow.ram;

        if (definedRam < Math.min(hackScriptRam, weakenScriptRam, growScriptRam)) {
            return null;
        }

        let result = this.#executeAnalysis(definedRam, hackScriptRam, weakenScriptRam, growScriptRam, target);

        return result.threads;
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
     * Starts loop strategy
     * @param {object} usableServers
     */
    #startLoopStrategy(usableServers) {
        for (let serverName in usableServers) {
            let server = usableServers[serverName];
            let definedRam = server.availableRam / server.targets.length;
            for (let j = 0; j < server.targets.length; j++) {
                let target = server.targets[j];
                let threads = this.#calculateLoopThreads(target, definedRam);
                if (threads != null) {
                    if (threads.hack > 0) this.ns.exec(this.utils.getHackingScripts().loopHack.path, server.name, threads.hack, target);
                    if (threads.weaken > 0) this.ns.exec(this.utils.getHackingScripts().loopWeaken.path, server.name, threads.weaken, target);
                    if (threads.grow > 0) this.ns.exec(this.utils.getHackingScripts().loopGrow.path, server.name, threads.grow, target);
                }
            }
        }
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
        if (strategy === "loop") {
            this.print("Starting execution of Loop Strategy on " + usableServersSorted.length + " hosts with " + targetsSorted.length + " targets");
            this.#startLoopStrategy(usableServers);
        } else if (strategy === "self") {
            this.print("Starting execution of Self Contained Strategy on " + usableServersSorted.length + " hosts with " + targetsSorted.length + " targets");
            this.#startSelfContainedStrategy(usableServers);
        } else if (strategy === "shareRam") {
            this.print("Starting execution of Share Strategy on " + usableServersSorted.length + " hosts");
            this.#startShareRamStrategy(usableServers);
        }
    }
}