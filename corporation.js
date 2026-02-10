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
    let divisionName = corporation.divisions[0];
    let division = ns.corporation.getDivision(divisionName);
    // Expand division to cities
    await syncRun(
        ns, "core/corporation/expandToCities.js",
        "--divisionName", divisionName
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
            maxWarehouse = 8;
            maxResearchPoints = 700;
            let maxChemWarehouse = 2;
            let maxChemResearchPoints = 390;
            let maxChemEmployees = 3;
            // Create first chemical division
            let createChemical = true;
            for (let divisionName of corporation.divisions) {
                let division = ns.corporation.getDivision(divisionName);
                if (division.type === "Chemical") {
                    createChemical = false;
                }
            }
            if (createChemical) {
                ns.corporation.expandIndustry("Chemical", Config.CHEM_DIVISION_NAME);
            }
            let chemDivision = ns.corporation.getDivision(Config.CHEM_DIVISION_NAME);
            // Purchase warehouses
            await syncRun(
                ns, "core/corporation/purchaseWarehouses.js",
                "--divisionName", Config.CHEM_DIVISION_NAME
            );
            // Expand chemical division to cities
            await syncRun(
                ns, "core/corporation/expandToCities.js",
                "--divisionName", Config.CHEM_DIVISION_NAME
            );
            // Hire remaining employees
            await syncRun(
                ns, "core/corporation/hireEmployees.js",
                "--divisionName", Config.CHEM_DIVISION_NAME
            );
            if (chemDivision.researchPoints < maxChemResearchPoints) {
                // Set jobs to R&D
                await syncRun(
                    ns, "core/corporation/setJobs.js",
                    "--divisionName", Config.CHEM_DIVISION_NAME,
                    "--research", maxChemEmployees
                );
            } else {
                // Set others jobs
                await syncRun(
                    ns, "core/corporation/setJobs.js",
                    "--divisionName", Config.CHEM_DIVISION_NAME,
                    "--operations", 1,
                    "--engineer", 1,
                    "--management", 1
                );
            }
            // Upgrade warehouses
            await syncRun(
                ns, "core/corporation/upgradeWarehouses.js",
                "--divisionName", Config.CHEM_DIVISION_NAME,
                "--max", maxChemWarehouse
            );
            // Buy boost materials
            await syncRun(
                ns, "core/corporation/buyBoostMaterials.js",
                "--divisionName", Config.CHEM_DIVISION_NAME,
                "--max", maxBoostMaterials
            );
            // Export to agro
            await syncRun(
                ns, "core/corporation/exportMaterials.js",
                "--sourceDivisionName", Config.CHEM_DIVISION_NAME,
                "--targetDivisionName", divisionName,
                "--material", "Chemicals"
            );
        }
        // Upgrade office
        await syncRun(
            ns, "core/corporation/upgradeOffices.js",
            "--divisionName", divisionName,
            "--size", maxEmployees
        );
        // Hire remaining employees
        await syncRun(
            ns, "core/corporation/hireEmployees.js",
            "--divisionName", divisionName
        );
        if (division.researchPoints < maxResearchPoints) {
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
                "--operations", maxEmployees / 4,
                "--engineer", maxEmployees / 4,
                "--business", maxEmployees / 4,
                "--management", maxEmployees / 4
            );
        }
        // Set materials to optimum price
        await syncRun(
            ns, "core/corporation/setMaterialsPrice.js",
            "--divisionName", divisionName,
            "--material", "Food",
            "--material", "Plants"
        );
        // Buy boost materials
        await syncRun(
            ns, "core/corporation/buyBoostMaterials.js",
            "--divisionName", divisionName,
            "--max", maxBoostMaterials
        );
        // Upgrade warehouses
        await syncRun(
            ns, "core/corporation/upgradeWarehouses.js",
            "--divisionName", divisionName,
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
                "--max", maxUpgrades
            );
        }
        // Hiring AdVerts
        await syncRun(
            ns, "core/corporation/hireAdVerts.js",
            "--divisionName", divisionName,
            "--max", maxAdverts
        );
        //if (office.avgMorale < office.maxMorale) {
        // TODO
        //}
        await ns.sleep(2000);
    }
}