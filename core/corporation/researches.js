import { Division } from "core/corporation/division";

export class ResearchManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
        ns.corporation.getConstants().res
        this.researchHiTech = [
            ["Hi-Tech R&D Laboratory"]
        ];
        this.researchMarketTA = [
            ["Market-TA.I", "Market-TA.II"]
        ];
        this.researchesEmployee = [
            ["Automatic Drug Administration", "Go-Juice"],
            ["Automatic Drug Administration", "CPH4 Injections"],
            ["Overclock"],
            ["Sti.mu"]
        ];
        this.researchesProduction = [
            ["Drones", "Drones - Assembly"],
            ["Drones", "Drones - Transport"],
            ["Self-Correcting Assemblers"]
        ];
        this.researchesProduct = [
            ["uPgrade: Fulcrum"]
        ];
    }

    /**
     * Check if all unlocked
     */
    isAllUnlocked() {
        let allResearches = [];
        let allUnlocked = true;
        allResearches = allResearches.concat(this.researchHiTech);
        allResearches = allResearches.concat(this.researchMarketTA);
        allResearches = allResearches.concat(this.researchesEmployee);
        allResearches = allResearches.concat(this.researchesProduction);
        if (this.division.makesProducts) {
            allResearches = allResearches.concat(this.researchesProduct);
        }
        for (let researchSet of allResearches) {
            for (let researchName of researchSet) {
                if (!this.ns.corporation.hasResearched(this.division.name, researchName)) {
                    allUnlocked = false;
                }
            }
        }
        return allUnlocked;
    }

    /**
     * Buy a research set
     * @param {string[][]} researches
     * @param {number} max 
     */
    buyResearches(researches, max) {
        let hasResearched = this.ns.corporation.hasResearched;
        let research = this.ns.corporation.research;
        let getResearchCost = this.ns.corporation.getResearchCost;
        for (let researchSet of researches) {
            let cost = 0;
            for (let researchName of researchSet) {
                cost += !hasResearched(this.division.name, researchName) ? getResearchCost(this.division.name, researchName) : 0;
            }
            if (cost <= this.division.researchPoints * max) {
                for (let researchName of researchSet) {
                    if (!hasResearched(this.division.name, researchName)) {
                        research(this.division.name, researchName);
                    }
                }
            }
        }
    }

    /**
     * Buy all researches, if it can
     */
    buyAllResearch() {
        this.buyResearches(this.researchHiTech, 1);
        this.buyResearches(this.researchMarketTA, 0.8);
        this.buyResearches(this.researchesEmployee, 0.2);
        this.buyResearches(this.researchesProduction, 0.1);
        if (this.division.makesProducts) {
            this.buyResearches(this.researchesProduct, 0.1);
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Managing research...");
    let researchManager = new ResearchManager(ns, cmd.divisionName);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!researchManager.inCity(cityName)) {
            continue;
        }
        researchManager.buyAllResearch();
    }
}