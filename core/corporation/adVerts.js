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
     * @param {number} max 
     */
    hireAdVert(max) {
        let cost = this.ns.corporation.getHireAdVertCost(this.division.name);
        let funds = this.ns.corporation.getCorporation().funds;

        if ((max === 0 && cost < funds * 0.01) || (max > 0 && this.ns.corporation.getHireAdVertCount(this.division.name) < max)) {
            this.ns.corporation.hireAdVert(this.division.name);
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["max", 0]
    ]);

    ns.print("Managing AdVerts...");
    let adVertsManager = new AdVertsManager(ns, cmd.divisionName);
    adVertsManager.hireAdVert(cmd.max);
}