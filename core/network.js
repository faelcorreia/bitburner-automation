import { PriorityQueue } from "lib/priorityQueue";
import { Script } from "models/script";
import { Server } from "models/server";
import { Target } from "models/target";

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
        /** @type {PriorityQueue} */
        this.targetsQueue = new PriorityQueue();
        /** @type {object} */
        this.reservedRAM = {};
        /** @type {object} */
        this.temporaryReservedRAM = {};
        /** @type {number[]} */
        this.freeNetworkRAM = [];
        /** @type {object} */
        this.scripts = {
            // Scripts for HWGW strategy
            hack: new Script(this.ns, "core/workers/hack.js"),
            weaken: new Script(this.ns, "core/workers/weaken.js"),
            grow: new Script(this.ns, "core/workers/grow.js"),
            // Script for self-contained strategy
            self: new Script(this.ns, "core/workers/self.js"),
            // Script for share strategy
            shareRam: new Script(this.ns, "core/workers/shareRam.js")
        };

        if (resetNetwork) {
            this.resetNetwork(refreshScripts);
        }
    }

    /**
     * Returns the size of the targets queue
     * @returns {number} size of the queue
     */
    getQueueSize() {
        return this.targetsQueue.getSize();
    }

    /**
     * Enqueue all targets
     */
    #enqueueTargets() {
        for (let target of this.targets) {
            if (!target.processed) {
                this.enqueueTarget(target);
                target.processed = true;
            }
        }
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
    resetNetwork(refreshScripts = false) {
        let servers = this.getServers()
        this.freeNetworkRAM = [];

        for (let server of servers) {
            // Determine which servers can run scripts
            if (this.canBeUsed(server)) {
                if (refreshScripts) {
                    this.#killScripts(server);
                    this.#copyScripts(server);
                }
                if (!this.#isAKnownServer(server)) {
                    this.servers.push(server);
                }
                this.freeNetworkRAM.push(this.#getFreeRam(server));
            }

            // Determine which servers can be targets
            if (!this.#isAKnownTarget(server) && this.canBeTarget(server)) {
                let target = new Target(server);
                this.targets.push(target);
            }
        }

        // Sort servers to prioritization
        this.#sortServers();
        // Schedule targets on the queue
        this.#enqueueTargets();
        // Share idle RAM
        this.#shareIdleRam();
    }

    /**
     * Checks if server can be used for hacking
     * @param {Server} server 
     * @returns {boolean}
     */
    canBeUsed(server) {
        return this.ns.hasRootAccess(server.name) &&
            this.ns.getServerMaxRam(server.name) > 0;
    }

    /**
     * Checks if server can be target
     * @param {Server} server 
     * @returns {boolean}
     */
    canBeTarget(server) {
        return this.ns.hasRootAccess(server.name) &&
            this.ns.getServerMaxMoney(server.name) > 0 &&
            this.ns.getServerRequiredHackingLevel(server.name) <= this.ns.getHackingLevel();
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
     * Allocate on a pool of servers
     * @param {Target} target target to allocate on servers
     * @param {Server[]} servers pool of servers
     * @param {number[]} serversFreeRAM free RAM on the pool of servers
     * @param {number} cores number of cores the pool of servers have 
     * @param {object} [paramsCalculationFunction=null] function to calculate target params
     * @returns {object} allocation of threads in each server, null if not RAM available
     */
    #allocate(target, servers, serversFreeRAM, cores, paramsCalculationFunction = null) {
        if (!paramsCalculationFunction) {
            return null;
        }
        let params = paramsCalculationFunction(target, serversFreeRAM, cores);
        if (!params) {
            return null;
        }
        target.params = params;
        let allocation = [];
        let notScheduledThreads = 0;
        // Sort phases by RAM, descending
        let phases = Object.keys(params.phases).sort((a, b) => {
            if (params.phases[a].runInOneServer && !params.phases[b].runInOneServer) {
                return -1;
            } else if (!params.phases[a].runInOneServer && params.phases[b].runInOneServer) {
                return 1;
            } else {
                params.phases[b].script.ram - params.phases[a].script.ram
            }
        });
        for (let phase of phases) {
            let phaseThreads = params.phases[phase].threads;
            let runPhaseInOneServer = params.phases[phase].runInOneServer;
            if (phaseThreads == 0) {
                continue;
            }
            notScheduledThreads += phaseThreads;
            for (let server of servers) {
                // Try to schedule maximum threads on the current server
                let maxThreads = Math.floor(this.#getFreeRam(server) / params.phases[phase].script.ram);
                // If run in one server, needs to have enough RAM for all threads
                if (runPhaseInOneServer && maxThreads < phaseThreads) {
                    continue;
                }
                // Otherwise, continue to schedule in multiple servers
                let scheduledThreads = 0;
                if (maxThreads > 0) {
                    scheduledThreads = phaseThreads;
                    if (maxThreads < phaseThreads) {
                        scheduledThreads = maxThreads
                    }
                } else {
                    continue;
                }

                phaseThreads -= scheduledThreads;
                notScheduledThreads -= scheduledThreads;
                // Reserve RAM for calculations
                this.#reserveTemporaryServerRAM(server, scheduledThreads * params.phases[phase].script.ram);

                allocation.push({
                    server: server,
                    phase: phase,
                    threads: scheduledThreads
                });
                if (phaseThreads == 0) {
                    break;
                }
            }
        }
        // Can't schedule all threads needed 
        if (notScheduledThreads > 0) {
            return null;
        }
        return allocation;
    }

    /**
     * Allocate target to servers
     * @param {Target} target target to allocate on servers
     * @param {object} [paramsCalculationFunction=null] function to calculate target params
     * @returns {object} allocation of threads in each server, null if not RAM available
     */
    allocate(target, paramsCalculationFunction = null) {
        let allocation = null;
        let serversByCores = {};
        for (let server of this.servers) {
            let cores = this.ns.getServer(server.name).cpuCores;
            if (!(cores in serversByCores)) {
                serversByCores[cores] = {
                    servers: [],
                    maxRAM: 0
                };
            }
            serversByCores[cores].servers.push(server);
            serversByCores[cores].maxRAM = Math.max(serversByCores[cores].maxRAM, this.#getFreeRam(server));
        }

        let coresList = Object.keys(serversByCores).map((x) => parseInt(x));
        coresList.sort((a, b) => serversByCores[b].maxRAM - serversByCores[a].maxRAM);
        for (let cores of coresList) {
            let serversFreeRAM = [];
            let servers = serversByCores[cores].servers;
            for (let server of servers) {
                serversFreeRAM.push(this.#getFreeRam(server));
            }
            allocation = this.#allocate(target, servers, serversFreeRAM, cores, paramsCalculationFunction);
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
            if (!this.#isServerSharingRAM(server) && this.#getFreeRam(server) >= this.scripts.shareRam.ram) {
                let threads = Math.floor(this.#getFreeRam(server) / this.scripts.shareRam.ram);
                if (threads > 0) {
                    this.#shareServerRam(server, threads);
                }
            }
        }
    }

    /**
     * Sorts servers by cpu core descending than by free RAM ascending
     */
    #sortServers() {
        this.servers.sort((a, b) => {
            return this.#getFreeRam(a) - this.#getFreeRam(b);
        });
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
    enqueueTarget(target) {
        // Enqueue with priority based on efficiency
        // Invert efficiency to have higher efficiency with higher priority (lower number)
        this.targetsQueue.enqueue(target, 1 / target.getEfficiency());
    }

    /**
     * Get target from the queue
     * @returns {Target} first target on queue
     */
    dequeueTarget() {
        return this.targetsQueue.dequeue();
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
