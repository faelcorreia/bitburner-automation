/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["material", []],
    ]);

    ns.print("Checking materials...");
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!ns.corporation.getDivision(cmd.divisionName).cities.includes(cityName)) {
            continue;
        }
        for (let materialName of cmd.material) {
            ns.corporation.sellMaterial(cmd.divisionName, cityName, materialName, "MAX", "MP");
        }
    }
}