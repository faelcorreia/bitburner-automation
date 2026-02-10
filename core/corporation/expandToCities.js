/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ])

    ns.print("Checking to cities expansion...");
    let division = ns.corporation.getDivision(cmd.divisionName);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!division.cities.includes(cityName)) {
            try {
                ns.corporation.expandCity(cmd.divisionName, cityName);
            }
            catch (exception) {
                ns.print(exception);
            }
            ns.print("Expanded to city " + cityName);
        }
    }
}