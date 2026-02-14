import { Division } from "core/corporation/division";

class AdVertsManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Hire AdVert
     */
    hireAdVert() {
        let cost = this.ns.corporation.getHireAdVertCost(this.division.name);
        let funds = this.ns.corporation.getCorporation().funds;
        
        if (cost < funds * 0.01) {
            this.ns.corporation.hireAdVert(this.division.name);
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Managing AdVerts...");
    let adVertsManager = new AdVertsManager(ns, cmd.divisionName);
    adVertsManager.hireAdVert();
}