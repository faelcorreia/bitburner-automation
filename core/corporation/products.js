import { Division } from "core/corporation/division";

export class ProductsManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Make and sell products
     * @param {number} budget 
     * @param {string} cityName 
     */
    manageProducts(budget, cityName) {
        if (this.industryData.makesProducts) {
            let researching = false;
            for (let productName of this.division.products) {
                let product = this.ns.corporation.getProduct(this.division.name, cityName, productName);
                if (product.developmentProgress < 100) {
                    researching = true;
                } else {
                    if (product.advertisingInvestment * 10 < budget / 2 && product.designInvestment * 10 < budget / 2) {
                        // TODO product recreation
                    } else {
                        this.ns.corporation.sellProduct(this.division.name, cityName, productName, "MAX", "MP", true);
                        if (this.ns.corporation.hasResearched(this.division.name, "Market-TA.I")) {
                            this.ns.corporation.setProductMarketTA1(this.division.name, productName, true);
                        }
                        if (this.ns.corporation.hasResearched(this.division.name, "Market-TA.II")) {
                            this.ns.corporation.setProductMarketTA2(this.division.name, productName, true);
                        }
                    }
                }
            }
            if (this.division.products.length < this.division.maxProducts && !researching) {
                this.ns.corporation.makeProduct(this.division.name, cityName, this.division.type + " " + Math.ceil(Math.random() * 100), budget / 2, budget / 2);
                this.division = this.ns.corporation.getDivision(this.division.name);
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    ns.print("Managing products...");
    let budget = ns.corporation.getCorporation().funds * 0.2;
    let productsManager = new ProductsManager(ns, cmd.divisionName);
    let division = productsManager.division;
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!productsManager.inCity(cityName)) {
            continue;
        }
        if (!ns.corporation.hasWarehouse(division.name, cityName)) {
            continue;
        }
        productsManager.manageProducts(budget, cityName);
    }
}