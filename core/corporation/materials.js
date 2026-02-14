import { Division } from "core/corporation/division";

class MaterialsManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Manage materials
     * @param {string} cityName 
     */
    manageMaterials(cityName) {
        if (this.industryData.makesMaterials) {
            for (let materialName of this.industryData.producedMaterials) {
                this.ns.corporation.sellMaterial(this.division.name, cityName, materialName, "MAX", "MP");
                if (this.ns.corporation.hasResearched(this.division.name, "Market-TA.I")) {
                    this.ns.corporation.setMaterialMarketTA1(this.division.name, cityName, materialName, true);
                }
                if (this.ns.corporation.hasResearched(this.division.name, "Market-TA.II")) {
                    this.ns.corporation.setMaterialMarketTA2(this.division.name, cityName, materialName, true);
                }
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Managing materials...");
    let materialsManager = new MaterialsManager(ns, cmd.divisionName);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!materialsManager.inCity(cityName)) {
            continue;
        }
        if (!ns.corporation.hasWarehouse(cmd.divisionName, cityName)) {
            continue;
        }
        materialsManager.manageMaterials(cityName);
    }
}