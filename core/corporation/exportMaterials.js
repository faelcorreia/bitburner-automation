/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["sourceDivisionName", null],
        ["targetDivisionName", null],
        ["material", []],
    ]);

    ns.print("Checking export materials...");
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!ns.corporation.getDivision(cmd.sourceDivisionName).cities.includes(cityName)) {
            continue;
        }
        if (!ns.corporation.hasWarehouse(cmd.sourceDivisionName, cityName)) {
            continue;
        }
        for (let materialName of cmd.material) {
            let material = ns.corporation.getMaterial(cmd.sourceDivisionName, cityName, materialName);
            let alreadyExports = material.exports.find(e => e.division === cmd.targetDivisionName && e.city === cityName);
            if (!alreadyExports) {
                ns.corporation.exportMaterial(cmd.sourceDivisionName, cityName, cmd.targetDivisionName, cityName, materialName, "MAX");
            }
        }
    }
}