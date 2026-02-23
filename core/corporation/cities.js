import { Division } from "core/corporation/division";

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ])

    ns.print("Managing cities expansion...");
    let division = new Division(ns, cmd.divisionName);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!division.inCity(cityName)) {
            ns.corporation.expandCity(cmd.divisionName, cityName);
            ns.print(`Expanded to city ${cityName}`);
        }
    }
}