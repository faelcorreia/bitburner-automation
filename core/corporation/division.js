import * as Config from "config/config"

export class Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName = null, divisionType = null) {
        this.ns = ns;
        if (!divisionName && divisionType) {
            divisionName = this.#createDivision(divisionType);
        }
        this.division = ns.corporation.getDivision(divisionName);
        this.industryData = ns.corporation.getIndustryData(this.division.type);
    }

    /**
     * Checks if division is in city
     * @param {string} cityName 
     * @returns {boolean}
     */
    inCity(cityName) {
        return this.division.cities.includes(cityName);
    }

    /**
     * Create a division
     * @param {string} divisionType
     * @returns {string}
     */
    #createDivision(divisionType) {
        let funds = this.ns.corporation.getCorporation().funds;
        for (let divisionName of this.ns.corporation.getCorporation().divisions) {
            let division = this.ns.corporation.getDivision(divisionName);
            if (division.type === divisionType) {
                return divisionName;
            }
        }
        let divisionNames = Config.CORPORATION_NAMES[divisionType].divisionNames;
        let index = Math.round(Math.random() * (divisionNames.length - 1))
        let divisionName = divisionNames[index];
        this.industryData = this.ns.corporation.getIndustryData(divisionType);
        if (this.industryData.startingCost < funds) {
            this.ns.corporation.expandIndustry(divisionType, divisionName);
        }
        return divisionName;
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["divisionType", null]
    ]);

    new Division(ns, cmd.divisionName, cmd.divisionType);
}