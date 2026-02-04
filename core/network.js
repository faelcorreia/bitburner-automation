import { Script } from "models/script";
import { Server } from "models/server";
import { Target } from "models/target";

// Workaround to prevent queueing large targets
// Resolution for this is a better threads generation based on allocation
const MAXIMUM_STABLE_CYCLE_TIME = 5 * 60 * 1000;

export class Network {
    /** @type {Server[]} */
    static servers = [];
    /** @type {Set<Server>} */
    static serversSharingRam = new Set();
    /** @type {Target[]} */
    static targets = [];
    /** @type {Target[]} */
    static targetsQueue = [];
    /** @type {Set<Target>} */
    static targetsBeingAttacked = new Set();
    /** @type {number} */
    static freeNetworkRAM = 0;
    /** @type {object} */
    static reservedRAM = {};
    static scripts = {};

    /**
     * @param {NS} ns
     * @param {boolean} [refreshScripts=false] 
     */
    constructor(ns, refreshScripts = false) {
        this.ns = ns;
        /** @type {Server[]} */
        this.servers = [];
        /** @type {Set<Server>} */
        this.serversSharingRam = new Set();
        /** @type {Target[]} */
        this.targets = [];
        /** @type {Target[]} */
        this.targetsQueue = [];
        /** @type {Set<Target>} */
        this.targetsBeingAttacked = new Set();
        /** @type {object} */
        this.reservedRAM = {};
        /** @type {number} */
        this.freeNetworkRAM = 0;
        this.scripts = {
            // Scripts for HWGW strategy
            hwgwHack: new Script(this.ns, "core/workers/hwgwHack.js"),
            hwgwWeaken: new Script(this.ns, "core/workers/hwgwWeaken.js"),
            hwgwGrow: new Script(this.ns, "core/workers/hwgwGrow.js"),
            // Script for self-contained strategy
            self: new Script(this.ns, "core/workers/self.js"),
            // Script for share strategy
            shareRam: new Script(this.ns, "core/workers/shareRam.js")
        };
        this.#resetNetwork(refreshScripts);
    }

    getQueueSize() {
        return this.targetsQueue.length;
    }

    /**
     * Returns true if all targets with stableCycleTime < MAXIMUM_STABLE_CYCLE_TIME
     * are currently being attacked.
     * @returns {boolean}
     */
    #allShortCycleBeingAttacked() {
        for (let target of this.targets) {
            if (target.getStableCycleTime() < MAXIMUM_STABLE_CYCLE_TIME) {
                if (!this.#isTargetBeingAttacked(target)) {
                    return false;
                }
            }
        }
        return true;
    }

    /**
     * Schedule all targets with short cycle time
     */
    #scheduleShortCycleTargets() {
        this.resetReservedRAM();
        for (let target of this.targets) {
            if (target.getStableCycleTime() < MAXIMUM_STABLE_CYCLE_TIME && this.#isTargetIdle(target)) {
                // Check if there is enough RAM for target
                if (this.allocate(target)) {
                    this.addTargetToQueue(target);
                }
            }
        }
        this.resetReservedRAM();
    }
    /**
     * If all short cycle targets are currently being attacked, queue remaining targets
     */
    #scheduleLongCycleTargets() {
        this.resetReservedRAM();
        if (this.#allShortCycleBeingAttacked()) {
            for (let target of this.targets) {
                if (this.#isTargetIdle(target)) {
                    // Check if there is enough RAM for target
                    if (this.allocate(target)) {
                        this.addTargetToQueue(target);
                    }
                }
            }
        }
        this.resetReservedRAM();
    }

    /** 
     * Returns all servers from the network
     * @param {string} rootHost
     * @returns {Server[]}
     */
    getServers(rootHost = "home") {
        let serversMap = {};
        let path = [];
        this.#getServers(rootHost, serversMap, path);
        return Object.values(serversMap);
    }

    /** 
     * Recursive method to return all servers from the network
     * @param {string} host 
     * @param {object} serversMap 
     * @param {string[]} path 
     */
    #getServers(host, serversMap, path) {
        let _path = [...path].concat(host);
        serversMap[host] = new Server(this.ns, host, _path);
        let neighbors = this.ns.scan(host);
        if (neighbors.length > 0) {
            for (let neighbor of neighbors) {
                if (!(neighbor in serversMap)) {
                    this.#getServers(neighbor, serversMap, _path);
                }
            }
        }
    }

    /**
     * Kill all hacking scripts running in a servers
     * @param {Server} server 
     */
    #killScripts(server) {
        for (let scriptName in this.scripts) {
            let script = this.scripts[scriptName];
            this.ns.scriptKill(script.path, server.name);
        }
    }

    /**
     * Copy all hacking scripts to server
     * @param {Server} server 
     */
    #copyScripts(server) {
        for (let scriptName in this.scripts) {
            let script = this.scripts[scriptName];
            this.ns.scp(script.path, server.name);
        }
    }

    /**
     * Refresh all the network
     * @param {boolean} [refreshScripts=false] if workers scripts should be killed and recopied
     */
    #resetNetwork(refreshScripts = false) {
        let servers = this.getServers()
        this.freeNetworkRAM = 0;

        for (let server of servers) {
            if (refreshScripts)
                this.#killScripts(server);

            // Determine which servers are rooted
            if (this.ns.hasRootAccess(server.name)) {
                if (refreshScripts)
                    this.#copyScripts(server);

                this.freeNetworkRAM += server.getFreeRAM();
                if (!this.#isAKnownServer(server)) {
                    this.servers.push(server);
                }
            }

            // Determine which servers can be targets
            if (this.ns.hasRootAccess(server.name) &&
                this.ns.getServerMaxMoney(server.name) > 0 &&
                this.ns.getServerRequiredHackingLevel(server.name) <= this.ns.getHackingLevel()) {

                if (!this.#isAKnownTarget(server)) {
                    let target = new Target(server, this.scripts);
                    this.targets.push(target);
                }
            }
        }

        // Sort arrays to prioritization
        this.sortServers();
        this.sortTargets();

        this.#scheduleShortCycleTargets();
        //this.#scheduleLongCycleTargets();
    }

    /**
     * Check if target or server is a known target
     * @param {Server|Target} target 
     * @returns {boolean}
     */
    #isAKnownTarget(target) {
        return this.targets.some((x) => x.name === target.name);
    }

    /**
     * Check if server is a known server
     * @param {Server} server 
     * @returns {boolean}
     */
    #isAKnownServer(server) {
        return this.servers.some((x) => x.name === server.name);
    }

    /**
     * Check if target is in queue
     * @param {Target} target 
     * @returns {boolean}
     */
    #isTargetInQueue(target) {
        return this.targetsQueue.some((x) => x.name === target.name);
    }

    /**
     * Check if target is being attacked
     * @param {Target} target 
     * @returns {boolean}
     */
    #isTargetBeingAttacked(target) {
        return this.targetsBeingAttacked.has(target);
    }

    /**
     * Check if target is not in queue neither being attacked
     * @param {Target} target 
     * @returns {boolean}
     */
    #isTargetIdle(target) {
        return !this.#isTargetInQueue(target) && !this.#isTargetBeingAttacked(target);
    }

    /**
     * Check if server is sharing RAM
     * @param {Server} server 
     * @returns {boolean}
     */
    #isServerSharingRAM(server) {
        return this.serversSharingRam.has(server);
    }

    /**
     * Reserve Server RAM for calculations
     * @param {Server} server
     * @param {number} ramAmount 
     */
    #reserveServerRAM(server, ramAmount) {
        if (!(server.name in this.reservedRAM)) {
            this.reservedRAM[server.name] = 0;
        }
        this.reservedRAM[server.name] += ramAmount;
    }

    /**
     * Reset reserved RAM
     */
    resetReservedRAM() {
        for (let server of this.servers) {
            this.reservedRAM[server.name] = 0;
        }
    }

    /**
     * Get actual free RAM from server, reducing reserved RAM
     * @param {Server} server server 
     * @returns 
     */
    #getFreeRam(server) {
        let freeRAM = server.getFreeRAM();
        // Decrease the reserved RAM for this server
        if (server.name in this.reservedRAM) {
            freeRAM -= this.reservedRAM[server.name];
        }
        return freeRAM;
    }

    /**
     * Allocate target to servers
     * @param {Target} target target to allocate on servers
     * @returns {object} allocation of threads in each server, null if not RAM available
     */
    allocate(target) {
        if (!target.calculateParams(this.freeNetworkRAM)) {
            return null;
        }
        let allocation = [];
        let notScheduledThreads = 0;
        // Sort phases by RAM, descending
        let phases = Object.keys(target.params.phases).sort((a, b) => target.params.phases[b].script.ram - target.params.phases[a].script.ram);
        for (let phase of phases) {
            let phaseThreads = target.params.phases[phase].threads;
            if (phaseThreads == 0) {
                continue;
            }
            notScheduledThreads += phaseThreads;
            for (let server of this.servers) {
                // Try to schedule maximum threads on the current server
                let maximumThreads = Math.floor(this.#getFreeRam(server) / target.params.phases[phase].script.ram);
                let scheduledThreads = 0;
                if (maximumThreads > 0) {
                    scheduledThreads = phaseThreads;
                    if (maximumThreads < phaseThreads) {
                        scheduledThreads = maximumThreads
                    }
                } else {
                    continue;
                }

                phaseThreads -= scheduledThreads;
                notScheduledThreads -= scheduledThreads;
                // Reserve RAM for calculations
                this.#reserveServerRAM(server, scheduledThreads * target.params.phases[phase].script.ram);

                allocation.push({
                    server: server,
                    phase: phase,
                    script: target.params.phases[phase].script,
                    threads: scheduledThreads
                });
                if (phaseThreads == 0) {
                    break;
                }
            }
        }
        // Can't schedule all threads needed for selected mode 
        if (notScheduledThreads > 0) {
            return null;
        }

        return allocation;
    }

    /**
     * Share RAM if server is not running anything
     */
    shareIdleRam() {
        for (let i = 0; i < this.servers.length; i++) {
            let serverName = this.servers[i];
            if (this.ns.getServerUsedRam(serverName) == 0) {
                let threads = Math.floor(this.ns.getServerMaxRam(serverName) / this.scripts.shareRam.ram);
                if (threads > 0) {
                    this.#shareServerRam(serverName, threads);
                }
            }
        }
    }

    /**
     * Sorts servers by cpu core descending than by free RAM ascending
     */
    sortServers() {
        this.servers.sort((a, b) => {
            if (this.ns.getServer(b.name).cpuCores !== this.ns.getServer(a.name).cpuCores) {
                return this.ns.getServer(b.name).cpuCores - this.ns.getServer(a.name).cpuCores;
            }
            return a.getFreeRAM() - b.getFreeRAM();
        });
    }

    /**
     * Sort targets using custom methods
     */
    sortTargets() {
        this.targets.sort((a, b) => b.getEfficiency() - a.getEfficiency());
    }

    /**
     * Share RAM from server
     * @param {Server} server 
     * @param {number} threads 
     * @returns {boolean} false if server is already sharing RAM, true otherwise
     */
    #shareServerRam(server, threads) {
        if (!this.#isServerSharingRAM(server)) {
            this.ns.exec(this.scripts.shareRam.path, server.name, threads);
            this.serversSharingRam.add(server);
            return true;
        }
        return false;
    }

    /**
     * Unshare RAM from server
     * @param {Server} server
     * @returns {boolean} false if server was not sharing RAM, true otherwise
     */
    #unshareServerRam(server) {
        if (this.#isServerSharingRAM(server)) {
            this.ns.scriptKill(this.scripts.shareRam.path, server.name);
            this.serversSharingRam.delete(server);
            return true;
        }
        return false;
    }

    /**
     * Add target to queue
     * @param {Target} target target
     * @returns {boolean} if target was added to the queue
     */
    addTargetToQueue(target) {
        if (this.#isTargetInQueue(target)) {
            return false;
        }
        this.targetsQueue.push(target);
        return true;
    }

    /**
     * Get target from the queue
     * @returns {Target} first target on queue
     */
    getTargetFromQueue() {
        if (this.targetsQueue.length == 0) {
            return null;
        }

        let target = this.targetsQueue.shift();
        return target;
    }

    /**
     * Wrapper for ns.exec
     * @param {Script} script 
     * @param {Server} server 
     * @param {number} threads 
     * @param  {string|number|boolean} args 
     */
    exec(script, server, threads, ...args) {
        let pid = this.ns.exec(script.path, server.name, threads, ...args);
        if (pid == 0) {
            this.ns.print("Not possible to start " + script.path + " on " + server.name + " with " + threads + " threads and args " + args);
        }
        return pid;
    }

    /**
     * Deploy attacking script
     * @param {Script} script script 
     * @param {Server} server server name
     * @param {Target} target target name
     * @param {number} threads number of threads
     * @param  {...any} args args for script
     * @returns {number}
     */
    deployScript(script, server, target, threads, ...args) {
        if (!this.#isAKnownTarget(target)) {
            return 0;
        }
        if (this.#isServerSharingRAM(server)) {
            this.#unshareServerRam(server);
        }
        return this.exec(script, server, threads, ...args);
    }

    /**
     * Warn network that target is being attacked
     * @param {Target} target
     * @returns {boolean} false if target already was being attacked, true otherwise
     */
    attackStarted(target) {
        if (!this.#isTargetBeingAttacked(target)) {
            this.targetsBeingAttacked.add(target);
            this.#resetNetwork();
            return true;
        }
        return false;
    }

    /**
     * Warn network that attack stopped on target
     * @param {Target} target
     * @returns {boolean} false if target was not being attacked, true otherwise
     */
    attackStopped(target) {
        if (this.#isTargetBeingAttacked(target)) {
            this.targetsBeingAttacked.delete(target);
            this.#resetNetwork();
            return true;
        }
        return false;
    }

    /**
     * Returns target from target name
     * @param {string} targetName 
     * @returns 
     */
    getTarget(targetName) {
        let target = this.targets.find((x) => x.name === targetName);
        return target ? target : null;
    }
}
