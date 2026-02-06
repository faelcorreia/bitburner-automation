// File: utils.js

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
     * Returns RAM usage of current script
     * @param {NS} ns 
     * @returns {number}
     */
    static getCurrentScriptRAMUsage(ns) {
        return ns.getScriptRam(ns.getRunningScript().filename);
    }
}