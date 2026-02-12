import * as Config from "config/config"

/**
 * 
 * @param {number} boostStorage - boost storage to use
 * @param {Array} boostMaterials - array of boost materials
 */
function solveBoost(boostStorage, boostMaterials) {
    if (boostMaterials.length === 0) return {};
    const totalC = boostMaterials.reduce((a, b) => a + b.coefficient, 0);
    const totalS = boostMaterials.reduce((a, b) => a + b.size, 0);
    let results = [];
    let hasNegative = false;

    // Amount per material
    // https://github.com/bitburner-official/bitburner-src/blob/stable/src/Documentation/doc/advanced/corporation/boost-material.md    
    for (let material of boostMaterials) {
        const otherC = totalC - material.coefficient;
        const otherS = totalS - material.size;

        const numerator = boostStorage - 500 * ((material.size / material.coefficient) * otherC - otherS);
        const denominator = totalC / material.coefficient;

        const amount = (numerator / denominator) / material.size;

        if (amount < 0) {
            hasNegative = true;
        }

        results.push({ name: material.name, amount: amount, data: material });
    }

    // Check if negative result
    if (hasNegative) {
        // Filter only positive results
        const filteredMaterials = results
            .filter(res => res.amount > 0)
            .map(res => res.data);

        // Negative amount defined as 0
        const finalResults = {};
        results.forEach(res => {
            if (res.amount <= 0) finalResults[res.name] = 0;
        });

        // Recursion with remaining elements
        const subResults = solveBoost(boostStorage, filteredMaterials);
        return Object.assign(finalResults, subResults);
    }

    // Return everything if all are positive
    const finalMap = {};
    results.forEach(res => {
        finalMap[res.name] = Math.floor(res.amount);
    });
    return finalMap;
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null]
    ]);

    let boostMaterialsNames = [
        "AI Cores",
        "Hardware",
        "Real Estate",
        "Robots"
    ];

    ns.print("Checking boost materials...");
    let corporation = ns.corporation.getCorporation();
    let division = ns.corporation.getDivision(cmd.divisionName);
    let industryData = ns.corporation.getIndustryData(division.type);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!ns.corporation.getDivision(cmd.divisionName).cities.includes(cityName)) {
            continue;
        }
        let boostMaterials = [];
        let storageUsed = 0;
        for (let materialName of boostMaterialsNames) {
            let coefficient = 0;
            switch (materialName) {
                case "AI Cores":
                    coefficient = industryData.aiCoreFactor;
                    break;
                case "Hardware":
                    coefficient = industryData.hardwareFactor;
                    break;
                case "Real Estate":
                    coefficient = industryData.realEstateFactor;
                    break;
                case "Robots":
                    coefficient = industryData.robotFactor;
                    break;
            }
            let size = ns.corporation.getMaterialData(materialName).size
            let stored = ns.corporation.getMaterial(cmd.divisionName, cityName, materialName).stored;
            boostMaterials.push({
                name: materialName,
                size: size,
                coefficient: coefficient,
                stored: stored
            });
            storageUsed += size * stored;
        }
        // Storage for products or materials produced
        let totalSpaceProduced = 0;
        let producedQuantity = 0;
        if (industryData.makesProducts) {
            for (let productName of division.products) {
                let product = ns.corporation.getProduct(cmd.divisionName, cityName, productName);
                if (product.developmentProgress === 100) {
                    let maxSpace = Math.max(product.stored, product.productionAmount);
                    totalSpaceProduced += maxSpace * product.size;
                    producedQuantity += maxSpace;
                }
            }
        } else if (industryData.makesMaterials) {
            for (let materialName of industryData.producedMaterials) {
                let material = ns.corporation.getMaterial(cmd.divisionName, cityName, materialName);
                let materialData = ns.corporation.getMaterialData(materialName);
                let maxSpace = Math.max(material.stored, material.productionAmount);
                totalSpaceProduced += maxSpace * materialData.size;
                producedQuantity += maxSpace;
            }
        }
        // Storage for required materials
        let totalSpaceRequired = 0;
        for (let materialName in industryData.requiredMaterials) {
            let material = ns.corporation.getMaterialData(materialName);
            totalSpaceRequired += industryData.requiredMaterials[materialName] * material.size * producedQuantity;
        }
        let warehouse = ns.corporation.getWarehouse(cmd.divisionName, cityName);
        let separatedSpace = Math.max(Math.max(totalSpaceProduced, totalSpaceRequired) * 1.1, warehouse.size * 0.1);
        let boostStorage = warehouse.size - separatedSpace;


        // Resolve system using documentation
        let result = solveBoost(boostStorage, boostMaterials);

        // Get total amount
        let totalAmount = 0;
        for (let material of boostMaterials) {
            totalAmount += result[material.name];
        }

        // 50% of revenue per second (for all cities and divisions)
        let budget = (corporation.revenue * 0.5) / (6 * ns.corporation.getCorporation().divisions.length);

        for (let material of boostMaterials) {
            let materialData = ns.corporation.getMaterialData(material.name);
            let amount = result[material.name];
            let stored = material.stored;
            let materialBudget = (amount / totalAmount) * budget;
            let buyAmount = materialBudget / materialData.baseCost;
            if (stored < amount) {
                ns.corporation.buyMaterial(cmd.divisionName, cityName, material.name, buyAmount);
                ns.corporation.sellMaterial(cmd.divisionName, cityName, material.name, 0, 0);
            } else if (stored > amount * 1.1) {
                ns.corporation.buyMaterial(cmd.divisionName, cityName, material.name, 0);
                ns.corporation.sellMaterial(cmd.divisionName, cityName, material.name, stored * 0.01, "MP");
            } else {
                ns.corporation.buyMaterial(cmd.divisionName, cityName, material.name, 0);
                ns.corporation.sellMaterial(cmd.divisionName, cityName, material.name, 0, 0);
            }
        }
    }
}