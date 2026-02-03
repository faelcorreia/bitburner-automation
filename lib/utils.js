// File: utils.js

import { UI } from "lib/ui";

export class Utils {
    /** @param {NS} ns */
    constructor(ns) {
        this.ns = ns;
        this.programs = {
            brutessh: {
                name: "BruteSSH.exe",
                present: false,
                price: 500e3
            },
            ftpcrack: {
                name: "FTPCrack.exe",
                present: false,
                price: 1500e3
            },
            relaysmtp: {
                name: "relaySMTP.exe",
                present: false,
                price: 5e6
            },
            httpworm: {
                name: "HTTPWorm.exe",
                present: false,
                price: 30e6
            },
            sqlinject: {
                name: "SQLInject.exe",
                present: false,
                price: 250e6
            }
        };
        this.hackingScripts = {
            // Scripts for HWGW strategy
            hwgwHack: {
                path: "lib/workers/hwgwHack.js",
                ram: 0
            },
            hwgwWeaken: {
                path: "lib/workers/hwgwWeaken.js",
                ram: 0
            },
            hwgwGrow: {
                path: "lib/workers/hwgwGrow.js",
                ram: 0
            },
            // Scripts for loop strategy
            loopHack: {
                path: "lib/workers/loopHack.js",
                ram: 0
            },
            loopWeaken: {
                path: "lib/workers/loopWeaken.js",
                ram: 0
            },
            loopGrow: {
                path: "lib/workers/loopGrow.js",
                ram: 0
            },
            // Script for self-contained strategy
            self: {
                path: "lib/workers/self.js",
                ram: 0
            },
            // Script for share strategy
            shareRam: {
                path: "lib/workers/shareRam.js",
                ram: 0
            }
        };
        for (let script in this.hackingScripts) {
            this.hackingScripts[script].ram = this.ns.getScriptRam(this.hackingScripts[script].path);
        }
    }

    /** 
     * Returns all servers from the network
     * @param {string} rootHost
     * @returns {object}
     */
    getServers(rootHost = "home") {
        let servers = {};
        let path = [];
        this.#getServers(rootHost, servers, path);
        return servers;
    }

    /** 
     * Recursive method to return all servers from the network
     * @param {string} host 
     * @param {object} servers 
     * @param {string[]} path 
     */
    #getServers(host, servers, path) {
        let _path = [...path].concat(host);
        servers[host] = {
            path: _path
        }
        let neighbors = this.ns.scan(host);
        if (neighbors.length > 0) {
            for (let i = 0; i < neighbors.length; i++) {
                let neighbor = neighbors[i];
                if (!servers.hasOwnProperty(neighbor)) {
                    this.#getServers(neighbor, servers, _path);
                }
            }
        }
    }

    /**
     * Function to get available RAM on a server
     * @param {string} hostname
     * @returns {number}
     */
    getAvailableRam(hostname) {
        let reserved = 0.5;
        if (hostname === "home") {
            reserved = 64; // Leave 64 GB on Home
        }
        let availableRam = this.ns.getServerMaxRam(hostname) - ((this.ns.getServerUsedRam(hostname) + reserved));
        availableRam = Math.max(availableRam, 0)
        return availableRam;
    }

    /**
     * Generate new server name
     * @param {number} id 
     * @param {number} maxServers 
     * @returns {string}
     */
    generateServerName(id, maxServers) {
        maxServers = (maxServers).toString();
        id = (id).toString();
        if (id.length < maxServers.length) {
            let leadingZeros = maxServers.length - id.length;
            id = "0".repeat(leadingZeros) + id;
        }
        let serverName = "server-" + id;
        return serverName;
    }

    /**
     * Check if scripts can be run in this server
     * @param {string} hostname 
     * @param {string} strategy
     * @returns {boolean}
     */
    isServerUsable(hostname, strategy) {
        let totalScriptRam = 0;
        if (strategy == "hwgw") {
            totalScriptRam = Math.max(this.hackingScripts.loopHack.ram, this.hackingScripts.loopWeaken.ram, this.hackingScripts.loopGrow.ram);
        } else if (strategy == "loop") {
            totalScriptRam = this.hackingScripts.loopHack.ram + this.hackingScripts.loopWeaken.ram + this.hackingScripts.loopGrow.ram;
        } else if (strategy == "self") {
            totalScriptRam = this.hackingScripts.self.ram;
        } else if (strategy == "share") {
            totalScriptRam = this.hackingScripts.shareRam.ram;
        }
        return this.ns.hasRootAccess(hostname) && this.getAvailableRam(hostname) >= totalScriptRam;
    }

    /**
     * Check if server is hackable
     * @param {string} hostname 
     * @returns {boolean}
     */
    isServerHackable(hostname) {
        return this.ns.hasRootAccess(hostname) && this.ns.getServerMaxMoney(hostname) > 0 && this.ns.getServerRequiredHackingLevel(hostname) <= this.ns.getHackingLevel();
    }

    /**
     * Generate markdown visualization for 2D Array
     * @param {string[][]} tableData 
     * @returns {string}
     */
    generateMarkdownTable(tableData) {
        if (!tableData || tableData.length === 0) return "";

        for (let i = 0; i < tableData[0].length; i++) {
            tableData[0][i] = UI.styleText(tableData[0][i], { bold: true });
        }

        // Regex to identify ANSI escape codes (colors/styles)
        const ansiRegex = /\u001b\[[0-9;]*m/g;
        const getVisibleLength = (str) => String(str).replace(ansiRegex, "").length;
        // Calculate the maximum width for each column
        const columnWidths = tableData[0].map((_, colIndex) => {
            return Math.max(...tableData.map(row => getVisibleLength(row[colIndex])));
        });
        // Helper function to format a single row with padding
        const formatRow = (row) => {
            return "| " + row.map((cell, i) => {
                const strCell = String(cell);
                const padding = " ".repeat(columnWidths[i] - getVisibleLength(strCell));
                return strCell + padding;
            }).join(" | ") + " |";
        };
        // Create the Header row
        const header = formatRow(tableData[0]);
        // Create the Separator row (---)
        const separator = "| " + columnWidths.map(width => "-".repeat(width)).join(" | ") + " |";
        // Adjust rows to match the number of columns in the header
        let newTableData = tableData.slice(1);
        for (let i = 0; i < newTableData.length; i++) {
            newTableData[i] = newTableData[i].slice(0, tableData[0].length);
        }
        // Create the Data rows
        const body = newTableData.map(formatRow).join("\n");

        return `${header}\n${separator}\n${body}`;
    }

    /**
     * Sort 2D array data by column
     * @param {string[][]} tableData 
     * @param {number} columnIndex 
     * @param {boolean} ascending 
     * @returns {string[][]}
     */
    sortTableByColumn(tableData, columnIndex, ascending = true) {
        const header = tableData[0];
        const body = tableData.slice(1);

        body.sort((a, b) => {
            if (a[columnIndex] < b[columnIndex]) return ascending ? -1 : 1;
            if (a[columnIndex] > b[columnIndex]) return ascending ? 1 : -1;
            return 0;
        });

        return [header, ...body];
    }

    /**
     * Convert milliseconds to HH:mm:ss format
     * @param {number} milliseconds 
     * @returns {string}
     */
    millisecondsToTimeString(milliseconds) {
        let timeStr = new Date(milliseconds).toISOString();
        return timeStr.substring(11, timeStr.length - 5);
    }

    /**
     * List programs
     * @returns {object}
     */
    getPrograms() {
        for (let program in this.programs) {
            if (this.ns.fileExists(this.programs[program].name, "home")) {
                this.programs[program].present = true;
            }
        }
        return this.programs;
    }

    /**
     * Kill other scripts with same name, but different pid
     */
    killOthers() {
        // Killing others
        let processList = this.ns.ps();
        let scriptFileName = this.ns.getRunningScript().filename;
        for (let i = 0; i < processList.length; i++) {
            let process = processList[i];
            if (process.filename == scriptFileName && process.pid != this.ns.pid) {
                this.ns.kill(process.pid);
            }
        }
    }

    /**
     * Checks if Formulas.exe is already present
     * @returns {boolean}
     */
    isFormulasPresent() {
        return this.ns.fileExists("Formulas.exe", "home");
    }

    /**
     * Returns information about hacking scripts
     * @returns {object}
     */
    getHackingScripts() {
        return this.hackingScripts;
    }

    /**
     * Kill all hacking scripts running in a servers
     * @param {string} server 
     */
    killHackingScripts(server) {
        for (let script in this.hackingScripts) {
            this.ns.scriptKill(this.hackingScripts[script].path, server);
        }
    }

    /**
     * Copy all hacking scripts to server
     * @param {string} server 
     */
    copyScriptsToServer(server) {
        for (let script in this.hackingScripts) {
            this.ns.scp(this.hackingScripts[script].path, server);
        }
    }


    /**
     * Schedule servers
     * @param {object} usableServers
     * @param {string[]} usableServersSorted  
     * @param {object} targets
     * @param {string[]} targetsSorted
     * @param {boolean} repeatAdd
     */
    scheduleServers(usableServers, usableServersSorted, targets, targetsSorted, repeatAdd = false) {
        if (usableServersSorted.length > 0 && targetsSorted.length > 0) {
            let i = 0;
            let j = 0;
            let k = 0;
            let scheduledTargets = 0;
            for (i = 0; i < usableServersSorted.length && j < targetsSorted.length; i++) {
                let usableServerName = usableServersSorted[i];
                let usableServer = usableServers[usableServerName];
                let targetName = targetsSorted[j];
                let target = targets[targetName];
                usableServer.targets.push(target);
                target.servers.push(usableServerName);
                scheduledTargets += 1;
                if (repeatAdd) {
                    j = (j + 1) % targetsSorted.length;
                } else {
                    j += 1;
                }
            }
            if (scheduledTargets < targetsSorted.length) {
                i = 0;
                for (k = scheduledTargets; k < targetsSorted.length; k++) {
                    let usableServerName = usableServersSorted[i];
                    let usableServer = usableServers[usableServerName];
                    let targetName = targetsSorted[k];
                    let target = targets[targetName];
                    usableServer.targets.push(target);
                    target.servers.push(usableServerName);
                    i = (i + 1) % usableServersSorted.length;
                }
            }
        }
    }

    /**
     * Returns RAM usage of current script
     * @returns {number}
     */
    getCurrentScriptRAMUsage() {
        return this.ns.getScriptRam(this.ns.getRunningScript().filename);
    }
}