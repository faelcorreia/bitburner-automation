import { UI } from "lib/ui";
import { Utils } from "lib/utils";
import * as Config from "config/config";

/**
 * Execute a script and waits for its ending
 * @param {NS} ns 
 * @param {string} scriptPath 
 * @param  {...any} args 
 */
async function syncRun(ns, scriptPath, ...args) {
    let pid = ns.run(scriptPath, 1, ...args);
    if (pid > 0) {
        while (ns.isRunning(pid, "home")) {
            await ns.sleep(100);
        }
    }
}

async function createDivision(ns, divisionName, type, maxEmployees = 3, researchPoints = 0) {
    let createDivision = true;
    let corporation = ns.corporation.getCorporation();
    for (let existingDivision of corporation.divisions) {
        let division = ns.corporation.getDivision(existingDivision);
        if (division.type === type) {
            createDivision = false;
        }
    }
    if (createDivision) {
        ns.corporation.expandIndustry(type, divisionName);
    }
    let division = ns.corporation.getDivision(divisionName);
    // Purchase warehouses
    await syncRun(
        ns, "core/corporation/purchaseWarehouses.js",
        "--divisionName", divisionName
    );
    // Expand division to cities
    await syncRun(
        ns, "core/corporation/expandToCities.js",
        "--divisionName", divisionName
    );
    // Hire remaining employees
    await syncRun(
        ns, "core/corporation/hireEmployees.js",
        "--divisionName", divisionName
    );
    if (division.researchPoints < researchPoints) {
        // Set jobs to R&D
        await syncRun(
            ns, "core/corporation/setJobs.js",
            "--divisionName", divisionName,
            "--research", maxEmployees
        );
    } else {
        // Set others jobs
        await syncRun(
            ns, "core/corporation/setJobs.js",
            "--divisionName", divisionName,
            "--operations", 1,
            "--engineer", 1,
            "--management", 1
        );
    }
}

/** @param {NS} ns  */
export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "CORP"));
    let utils = new Utils(ns);
    utils.killOthers();

    // ROUND 1
    // Create CORP
    await syncRun(ns, "core/corporation/createCorporation.js");
    let corporation = ns.corporation.getCorporation();
    if (corporation.divisions.length < 1) {
        await syncRun(
            ns, "core/corporation/createDivision.js",
            "--divisionName", Config.AGRO_DIVISION_NAME,
            "--divisionType", "Agriculture"
        );
    }
    // Focus on first division
    let agroDivision = null;
    let agroDivisionName = null;
    for (let divisionName of corporation.divisions) {
        let division = ns.corporation.getDivision(divisionName);
        if (division.type == "Agriculture") {
            agroDivisionName = divisionName;
            agroDivision = division;
            break;
        }
    }

    // Expand division to cities
    await syncRun(
        ns, "core/corporation/expandToCities.js",
        "--divisionName", agroDivisionName
    );
    let round = 1;
    let maxEmployees = 4;
    let maxAdverts = 3;
    let maxWarehouse = 4;
    let maxBoostMaterials = 0.7;
    let maxResearchPoints = 55;
    let maxUpgrades = 3;
    while (true) {
        // Checks if round 2
        if (ns.corporation.hasUnlock("Export")) {
            round = 2;
            maxEmployees = 8;
            maxAdverts = 8;
            maxWarehouse = 20;
            maxResearchPoints = 700;
            let maxChemWarehouse = 5;
            let maxChemResearchPoints = 390;
            let maxChemEmployees = 3;
            // Create first chemical division
            await createDivision(ns, Config.CHEM_DIVISION_NAME, "Chemical", maxChemEmployees, maxChemResearchPoints);

            // Upgrade warehouses
            await syncRun(
                ns, "core/corporation/upgradeWarehouses.js",
                "--divisionName", Config.CHEM_DIVISION_NAME,
                "--max", maxChemWarehouse
            );
            // Buy boost materials
            await syncRun(
                ns, "core/corporation/buyBoostMaterials.js",
                "--divisionName", Config.CHEM_DIVISION_NAME
            );
            // Export to agro
            await syncRun(
                ns, "core/corporation/exportMaterials.js",
                "--sourceDivisionName", Config.CHEM_DIVISION_NAME,
                "--targetDivisionName", agroDivisionName,
                "--material", "Chemicals"
            );
        }
        // Checks if round 3
        if (ns.corporation.getUpgradeLevel("Wilson Analytics") > 0) {
            let maxTobaccoResearchPoints = 390;
            let maxTobaccoEmployees = 3;
            let maxWilsonUpgrades = 6;
            maxAdverts = 10;
            maxWarehouse = 40;            
            // Create first tobacco division
            await createDivision(ns, Config.TOBACCO_DIVISION_NAME, "Tobacco", maxTobaccoEmployees, maxTobaccoResearchPoints);
            // Export plants from Agro to Tobacco
            // Export to agro
            await syncRun(
                ns, "core/corporation/exportMaterials.js",
                "--sourceDivisionName", agroDivisionName,
                "--targetDivisionName", Config.TOBACCO_DIVISION_NAME,
                "--material", "Plants"
            );
            // Buy boost materials
            await syncRun(
                ns, "core/corporation/buyBoostMaterials.js",
                "--divisionName", Config.TOBACCO_DIVISION_NAME
            );
            // Make and sell product
            await syncRun(
                ns, "core/corporation/createProduct.js",
                "--divisionName", Config.TOBACCO_DIVISION_NAME
            )
            // Upgrade warehouses
            await syncRun(
                ns, "core/corporation/upgradeWarehouses.js",
                "--divisionName", Config.TOBACCO_DIVISION_NAME,
                "--max", maxWarehouse
            );
            // Buy upgrades
            await syncRun(
                ns, "core/corporation/buyUpgrades.js",
                "--upgrade", "Wilson Analytics",
                "--max", maxWilsonUpgrades
            );
            for (let divisionName of ns.corporation.getCorporation().divisions) {
                // Hiring AdVerts
                await syncRun(
                    ns, "core/corporation/hireAdVerts.js",
                    "--divisionName", divisionName,
                    "--max", maxAdverts
                );
            }
        }
        // Upgrade office
        await syncRun(
            ns, "core/corporation/upgradeOffices.js",
            "--divisionName", agroDivisionName,
            "--size", maxEmployees
        );
        // Hire remaining employees
        await syncRun(
            ns, "core/corporation/hireEmployees.js",
            "--divisionName", agroDivisionName
        );
        if (agroDivision.researchPoints < maxResearchPoints) {
            // Set jobs to R&D
            await syncRun(
                ns, "core/corporation/setJobs.js",
                "--divisionName", agroDivisionName,
                "--research", maxEmployees
            );
        } else {
            // Set others jobs
            await syncRun(
                ns, "core/corporation/setJobs.js",
                "--divisionName", agroDivisionName,
                "--operations", maxEmployees / 4,
                "--engineer", maxEmployees / 4,
                "--business", maxEmployees / 4,
                "--management", maxEmployees / 4
            );
        }
        // Set materials to optimum price
        await syncRun(
            ns, "core/corporation/setMaterialsPrice.js",
            "--divisionName", agroDivisionName,
            "--material", "Food",
            "--material", "Plants"
        );
        // Buy boost materials
        await syncRun(
            ns, "core/corporation/buyBoostMaterials.js",
            "--divisionName", agroDivisionName
        );
        // Upgrade warehouses
        await syncRun(
            ns, "core/corporation/upgradeWarehouses.js",
            "--divisionName", agroDivisionName,
            "--max", maxWarehouse
        );
        if (round == 1) {
            // Buy upgrades
            await syncRun(
                ns, "core/corporation/buyUpgrades.js",
                "--upgrade", "Smart Storage",
                "--max", maxUpgrades
            );
        } else if (round == 2) {
            // Buy upgrades
            await syncRun(
                ns, "core/corporation/buyUpgrades.js",
                "--upgrade", "Smart Storage",
                "--upgrade", "Smart Factories",
                "--max", 20
            );
        }
        // Hiring AdVerts
        await syncRun(
            ns, "core/corporation/hireAdVerts.js",
            "--divisionName", agroDivisionName,
            "--max", maxAdverts
        );
        //if (office.avgMorale < office.maxMorale) {
        // TODO
        //}
        await ns.sleep(2000);
    }
}