export class Division {
    /**
     * 
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        this.ns = ns;
        this.division = ns.corporation.getDivision(divisionName);
        this.industryData = ns.corporation.getIndustryData(this.division.type);
    }

    inCity(cityName) {
        return this.division.cities.includes(cityName);
    }
}