/** @param {NS} ns */
export async function main(ns) {
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        for (let divisionName of ns.corporation.getCorporation().divisions) {
            let division = ns.corporation.getDivision(divisionName);
            let industryData = ns.corporation.getIndustryData(division.type);
            if (industryData.makesMaterials) {
                for (let materialName of industryData.producedMaterials) {
                    let material = ns.corporation.getMaterial(divisionName, cityName, materialName);
                    for (let exportRoute of material.exports) {
                        ns.corporation.cancelExportMaterial(divisionName, cityName, exportRoute.division, exportRoute.city, materialName);
                    }
                }
            }
        }
    }
}