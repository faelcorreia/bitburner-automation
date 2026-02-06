import { Script } from "models/script";
import { Server } from "models/server";
import { Target } from "models/target";

// Workaround to prevent queueing large targets
// Resolution for this is a better threads generation based on allocation
const MAXIMUM_STABLE_CYCLE_TIME = 5 * 60 * 1000;

export class Network {
    /**
     * @param {NS} ns
     * @param {boolean} [refreshScripts=false] 
     */
    constructor(ns, refreshScripts = false, resetNetwork = false) {
        this.ns = ns;
        /** @type {Server[]} */
        this.servers = [];
        /** @type {object} */
        this.serversSharingRam = {};
        /** @type {Target[]} */
        this.targets = [];
        /** @type {Target[]} */
        this.targetsQueue = [];
        /** @type {object} */
        this.reservedRAM = {};
        /** @type {object} */
        this.temporaryReservedRAM = {};
        /** @type {object} */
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

        if (resetNetwork) {
            this.#resetNetwork(refreshScripts);
        }
    }

    /**
     * Returns the size of the targets queue
     * @returns {number} size of the queue
     */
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
                if (!target.processed) {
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
            if (!target.processed && target.getStableCycleTime() < MAXIMUM_STABLE_CYCLE_TIME) {
                // Check if there is enough RAM for target
                if (this.allocate(target)) {
                    this.addTargetToQueue(target);
                    target.processed = true;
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
                if (!target.processed && target.getStableCycleTime() >= MAXIMUM_STABLE_CYCLE_TIME) {
                    // Check if there is enough RAM for target
                    if (this.allocate(target)) {
                        this.addTargetToQueue(target);
                        target.processed = true;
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
        this.#scheduleLongCycleTargets();
        this.#shareIdleRam();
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
     * Check if server is sharing RAM
     * @param {Server} server 
     * @returns {boolean}
     */
    #isServerSharingRAM(server) {
        return server.name in this.serversSharingRam;
    }

    /**
     * Reserve Server RAM for calculations
     * @param {Server} server
     * @param {number} ramAmount 
     */
    #reserveTemporaryServerRAM(server, ramAmount) {
        if (!(server.name in this.temporaryReservedRAM)) {
            this.temporaryReservedRAM[server.name] = 0;
        }
        this.temporaryReservedRAM[server.name] += ramAmount;
    }

    #commitReservedServerRAM() {
        for (let server of this.servers) {
            this.reservedRAM[server.name] += this.temporaryReservedRAM[server.name];
        }
        this.#resetTemporaryReservedRAM();
    }

    /**
     * Reset reserved RAM
     */
    resetReservedRAM() {
        for (let server of this.servers) {
            this.reservedRAM[server.name] = 0;
        }
        this.#resetTemporaryReservedRAM();
    }

    #resetTemporaryReservedRAM() {
        for (let server of this.servers) {
            this.temporaryReservedRAM[server.name] = this.reservedRAM[server.name];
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
        if (server.name in this.temporaryReservedRAM) {
            freeRAM -= this.temporaryReservedRAM[server.name];
        }
        // Ignores RAM being shared
        if (server.name in this.serversSharingRam) {
            freeRAM += this.serversSharingRam[server.name] * this.scripts.shareRam.ram;
        }
        return Math.max(freeRAM, 0);
    }

    /**
     * Allocate on a subset of servers
     * @param {Target} target target to allocate on servers
     * @param {Server[]} servers subset of servers
     * @returns {object} allocation of threads in each server, null if not RAM available
     */
    #allocate(target, servers) {
        // Calculate free RAM on this subset of servers
        let freeNetworkRAM = 0;
        for (let server of servers) {
            freeNetworkRAM += this.#getFreeRam(server);
        }
        if (!target.calculateParams(freeNetworkRAM)) {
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
            for (let server of servers) {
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
                this.#reserveTemporaryServerRAM(server, scheduledThreads * target.params.phases[phase].script.ram);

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
     * Allocate target to servers
     * @param {Target} target target to allocate on servers
     * @returns {object} allocation of threads in each server, null if not RAM available
     */
    allocate(target) {
        let allocation = null;
        let serversByCores = {};
        for (let server of this.servers) {
            let cores = this.ns.getServer(server.name).cpuCores;
            if (!(cores in serversByCores)) {
                serversByCores[cores] = [];
            }
            serversByCores[cores].push(server);
        }
        let coresList = Object.keys(serversByCores).map((x) => parseInt(x));
        coresList.sort((a, b) => b - a);
        for (let cores of coresList) {
            let servers = serversByCores[cores];
            allocation = this.#allocate(target, servers);
            if (allocation) {
                this.#commitReservedServerRAM();
                break;
            }
            this.#resetTemporaryReservedRAM();
        }
        return allocation;
    }

    /**
     * Share RAM if server is not running anything
     */
    #shareIdleRam() {
        for (let server of this.servers) {
            if (this.ns.getServerUsedRam(server.name) == 0) {
                let threads = Math.floor(this.ns.getServerMaxRam(server.name) / this.scripts.shareRam.ram);
                if (threads > 0) {
                    this.#shareServerRam(server, threads);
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
            this.serversSharingRam[server.name] = threads;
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
            delete this.serversSharingRam[server.name];
            return true;
        }
        return false;
    }

    /**
     * Add target to queue
     * @param {Target} target target
     */
    addTargetToQueue(target) {
        this.targetsQueue.push(target);
    }

    /**
     * Get target from the queue
     * @returns {Target} first target on queue
     */
    getTargetFromQueue() {
        if (this.targetsQueue.length == 0) {
            return null;
        }
        return this.targetsQueue.shift();
    }

    /**
    * Warn network that target is being attacked
    */
    attackStarted() {
        this.#resetNetwork();
    }

    /**
     * Warn network that attack stopped on target
     * @param {Target} target
     * @returns {boolean} false if target was not being attacked, true otherwise
     */
    attackStopped(target) {
        this.#resetNetwork();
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
     * Returns target from target name
     * @param {string} targetName 
     * @returns 
     */
    getTarget(targetName) {
        let target = this.targets.find((x) => x.name === targetName);
        return target ? target : null;
    }
}
