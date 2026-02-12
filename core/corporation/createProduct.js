/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Checking products...");
    let budget = ns.corporation.getCorporation().funds * 0.1;
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        let division = ns.corporation.getDivision(cmd.divisionName);
        if (!division.cities.includes(cityName)) {
            continue;
        }
        if (!ns.corporation.hasWarehouse(cmd.divisionName, cityName)) {
            continue;
        }
        if (division.products.length < division.maxProducts) {
            for (let productName of division.products) {
                let product = ns.corporation.getProduct(cmd.divisionName, cityName, productName);
                if (product.developmentProgress < 100) {
                    ns.exit();
                } else {
                    ns.corporation.sellProduct(cmd.divisionName, cityName, productName, "MAX", "MP", true);
                }
            }
            ns.corporation.makeProduct(cmd.divisionName, cityName, division.type + " v" + (division.products.length + 1), budget / 2, budget / 2);

        }
    }
}