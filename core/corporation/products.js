import { Division } from "core/corporation/division";
import * as Config from "config/config";

export class ProductsManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName 
     */
    constructor(ns, divisionName) {
        super(ns, divisionName);
    }

    /**
     * Get random product name for new product
     * @returns {string}
     */
    #getNewProductName() {
        let newProductName = null;
        let productNames = [...Config.CORPORATION_NAMES[this.division.type].productNames];
        while (!newProductName) {
            let index = Math.round(Math.random() * (productNames.length - 1));
            if (!this.division.products.includes(productNames[index])) {
                newProductName = productNames[index];
            } else {
                productNames.splice(index, 1);
            }
        }
        return newProductName;
    }

    /**
     * Get creation job factors from actual product using Ceres
     * Not being used right now
     * @param {any} product
     * @returns {any}
     */
    async #getCreationJobFactors(product) {
        const { Ceres } = await import('https://cdn.jsdelivr.net/gh/Pterodactylus/Ceres.js@latest/dist/ceres.min.js');
        let solver = new Ceres();

        const jsonSystem = {
            "variables": {
                "a": {
                    "lowerbound": 0,
                    "guess": 1
                },
                "b": {
                    "lowerbound": 0,
                    "guess": 1
                },
                "c": {
                    "lowerbound": 0,
                    "guess": 1
                },
                "d": {
                    "lowerbound": 0,
                    "guess": 1
                },
                "e": {
                    "lowerbound": 0,
                    "guess": 1
                },
                "t": {
                    "lowerbound": 0,
                    "guess": 1
                }
            },
            "functions": [
                `t * (0.10 * a + 0.05 * b + 0.05 * c + 0.02 * d + 0.02 * e) - ${product.stats.quality}`,
                `t * (0.15 * a + 0.02 * b + 0.02 * c + 0.02 * d + 0.02 * e) - ${product.stats.performance}`,
                `t * (0.05 * a + 0.02 * b + 0.08 * c + 0.05 * d + 0.05 * e) - ${product.stats.durability}`,
                `t * (0.02 * a + 0.08 * b + 0.02 * c + 0.05 * d + 0.08 * e) - ${product.stats.reliability}`,
                `t * (0.08 * b + 0.05 * c + 0.02 * d + 0.10 * e)            - ${product.stats.aesthetics}`,
                `t * (0.08 * a + 0.05 * b + 0.02 * c + 0.05 * d + 0.05 * e) - ${product.stats.features}`
            ]
        };
        let solution = await solver.run(jsonSystem);
        let result = null;
        if (solution.success) {
            result = {
                "Engineer": solution.x[0],
                "Management": solution.x[1],
                "Research & Development": solution.x[2],
                "Operations": solution.x[3],
                "Business": solution.x[4]
            }
        }
        return result;
    }

    /**
     * Preview future rating of new product
     * @param {number} budget 
     * @param {string} cityName 
     * @returns {any}
     */
    #previewNewProductRating(budget, cityName) {
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        let operationsProd = office.employeeProductionByJob.Operations;
        let engineerProd = office.employeeProductionByJob.Engineer;
        let managementProd = office.employeeProductionByJob.Management;
        let totalEmployeeProd = operationsProd + engineerProd + managementProd;
        let managementFactor = 1 + (managementProd / (1.2 * totalEmployeeProd));
        let productDevelopmentMultiplier = (engineerProd ** 0.34 + operationsProd ** 0.2) * managementFactor;
        let progress = 0.01 * productDevelopmentMultiplier;
        let developmentProgress = 0;
        let positions = this.ns.corporation.getConstants().employeePositions;
        let creationJobFactors = {};
        for (let position of positions) {
            creationJobFactors[position] = 0;
        }
        while (developmentProgress < 100) {
            for (let position of positions) {
                creationJobFactors[position] += office.employeeProductionByJob[position] * progress * 0.01;
            }
            developmentProgress += progress;
        }
        let totalCreationJobFactors = 0;
        for (let position of positions) {
            totalCreationJobFactors += creationJobFactors[position];
        }
        let designInvestMult = 1 + (budget ** 0.1) * 0.01
        let scienceMult = 1 + (this.division.researchPoints ** this.industryData.scienceFactor) * 0.00125;

        let a = creationJobFactors["Engineer"];
        let b = creationJobFactors["Management"];
        let c = creationJobFactors["Research & Development"];
        let d = creationJobFactors["Operations"];
        let e = creationJobFactors["Business"];
        let balanceMult = 1.2 * a / totalCreationJobFactors +
            0.9 * b / totalCreationJobFactors +
            1.3 * c / totalCreationJobFactors +
            1.5 * d / totalCreationJobFactors +
            e / totalCreationJobFactors;
        let totalMult = balanceMult * designInvestMult * scienceMult;
        let stats = {
            quality: totalMult * (0.1 * a + 0.05 * b + 0.05 * c + 0.02 * d + 0.02 * e),
            performance: totalMult * (0.15 * a + 0.02 * b + 0.02 * c + 0.02 * d + 0.02 * e),
            durability: totalMult * (0.05 * a + 0.02 * b + 0.08 * c + 0.05 * d + 0.05 * e),
            reliability: totalMult * (0.02 * a + 0.08 * b + 0.02 * c + 0.05 * d + 0.08 * e),
            aesthetics: totalMult * (0.08 * b + 0.05 * c + 0.02 * d + 0.1 * e),
            features: totalMult * (0.08 * a + 0.05 * b + 0.02 * c + 0.05 * d + 0.05 * e)
        };
        return stats;
    }

    /**
     * Get product markup limit
     * @param {number[]} creationJobFactors 
     * @param {number} advertisingInvestment
     * @param {number} quality 
     * @param {number} effectiveRating 
     */
    #getProductMarkupLimit(creationJobFactors, advertisingInvestment, quality, effectiveRating) {
        let advertInvestMult = 1 + (advertisingInvestment ** 0.1) * 0.01;
        let positions = this.ns.corporation.getConstants().employeePositions;
        let totalCreationJobFactors = 0;
        for (let position of positions) {
            if (position in creationJobFactors) {
                totalCreationJobFactors += creationJobFactors[position];
            }
        }
        let businessRatio = creationJobFactors["Business"] / totalCreationJobFactors;
        let managementRatio = creationJobFactors["Management"] / totalCreationJobFactors;
        let businessManagementRatio = Math.max(businessRatio + managementRatio, 1 / totalCreationJobFactors);
        let productMarkup = 100 / (advertInvestMult * ((quality + 0.001) ** 0.65) * businessManagementRatio);
        let productMarkupLimit = Math.max(effectiveRating, 0.001) / productMarkup;
        return productMarkupLimit;
    }

    /**
     * Make and sell products
     * @param {string} cityName 
     */
    manageProducts(cityName) {
        let budget = this.ns.corporation.getCorporation().funds * 0.01;
        if (this.industryData.makesProducts) {
            let researching = false;
            for (let productName of this.division.products) {
                let product = this.ns.corporation.getProduct(this.division.name, cityName, productName);
                if (product.developmentProgress < 100) {
                    researching = true;
                } else {
                    let previewStats = this.#previewNewProductRating(budget, cityName);
                    let previewRating = 0;
                    for (let stat in previewStats) {
                        if (stat in this.industryData.product.ratingWeights) {
                            previewRating += previewStats[stat] * this.industryData.product.ratingWeights[stat];
                        }
                    }
                    // If new product would have 10 times better rating, discontinue the old product
                    if (previewRating / product.rating > 10 && this.division.products.length === this.division.maxProducts) {
                        this.ns.corporation.discontinueProduct(this.division.name, productName);
                        this.division = this.ns.corporation.getDivision(this.division.name);
                    }
                    else {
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
                this.ns.corporation.makeProduct(this.division.name, cityName, this.#getNewProductName(), budget, budget);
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
        productsManager.manageProducts(cityName);
    }
}