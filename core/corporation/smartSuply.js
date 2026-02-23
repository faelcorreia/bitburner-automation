/** @param {NS} ns */
export async function main(ns) {
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        for (let divisionName of ns.corporation.getCorporation().divisions) {
            let division = ns.corporation.getDivision(divisionName);
            ns.corporation.setSmartSupply(divisionName, cityName, true);
            let industryData = ns.corporation.getIndustryData(division.type);
            for (let materialName of ns.corporation.getConstants().materialNames) {
                if (industryData.requiredMaterials[materialName] > 0)
                    ns.corporation.setSmartSupplyOption(divisionName, cityName, materialName, "leftovers");
            }
        }
    }
}