/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["research", 0],
        ["operations", 0],
        ["engineer", 0],
        ["business", 0],
        ["management", 0]
    ]);

    ns.print("Checking jobs...");
    let division = ns.corporation.getDivision(cmd.divisionName);
        
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        let set = [];
        if (!division.cities.includes(cityName)) {
            continue;
        }
        for (let job of ns.corporation.getConstants().employeePositions) {
            ns.corporation.setAutoJobAssignment(cmd.divisionName, cityName, job, 0);
        }
        if (cmd.research > 0) {
            ns.corporation.setAutoJobAssignment(cmd.divisionName, cityName, "Research & Development", cmd.research);
            set.push("Research & Development set to " + cmd.research);
        }
        if (cmd.operations > 0) {
            ns.corporation.setAutoJobAssignment(cmd.divisionName, cityName, "Operations", cmd.operations);
            set.push("Operations " + cmd.operations);
        }
        if (cmd.engineer > 0) {
            ns.corporation.setAutoJobAssignment(cmd.divisionName, cityName, "Engineer", cmd.engineer);
            set.push("Engineer set to " + cmd.engineer);
        }
        if (cmd.business > 0) {
            ns.corporation.setAutoJobAssignment(cmd.divisionName, cityName, "Business", cmd.business);
            set.push("Business set to " + cmd.business);
        }
        if (cmd.management > 0) {
            ns.corporation.setAutoJobAssignment(cmd.divisionName, cityName, "Management", cmd.management);
            set.push("Management set to " + cmd.management);
        }
        ns.print("- " + set.join(", ") + " in " + cityName);
    }
}