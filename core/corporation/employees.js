import { Division } from "core/corporation/division";
import * as Config from "config/config";
import { ResearchManager } from "core/corporation/researches";

class EmployeesManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName
     * @param {boolean} supportDivision 
     */
    constructor(ns, divisionName, supportDivision) {
        super(ns, divisionName);
        this.supportDivision = supportDivision;
        this.researchManager = new ResearchManager(ns, divisionName);
    }

    /**
     * Hire remaining employees
     * @param {string} cityName 
     */
    hireEmployees(cityName) {
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        for (let i = 0; i < office.size - office.numEmployees; i++) {
            this.ns.corporation.hireEmployee(this.division.name, cityName);
        }
    }

    /**
     * Remove all employees from all positions
     * @param {string} cityName 
     */
    removeAssignedEmployees(cityName) {
        for (let job of this.ns.corporation.getConstants().employeePositions) {
            this.ns.corporation.setAutoJobAssignment(this.division.name, cityName, job, 0);
        }
    }

    /**
     * Upgrade office to next size
     * @param {string} cityName
     * @param {number} max 
     */
    upgradeOffice(cityName, max) {
        let corporation = this.ns.corporation.getCorporation();
        let percent = 0.01 / (corporation.divisions.length * 6);
        if (this.supportDivision) {
            percent = 0.001 / (corporation.divisions.length * 6);
        }
        // Upgrade office to size
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        let budget = (corporation.funds * percent);
        let basePrice = this.ns.corporation.getConstants().officeSizeUpgradeCostBase;
        let maxSize = 3 * (Math.log(budget * 0.09 / basePrice + (1.09 ** (office.size / 3))) / Math.log(1.09))
        maxSize = Math.floor(maxSize);
        if (max > 0 && office.size < max) {
            maxSize = max;
        }
        if (maxSize - office.size > 0) {
            this.ns.corporation.upgradeOfficeSize(this.division.name, cityName, maxSize - office.size);
        }
    }

    /**
     * Assign employees based on the mode
     * @param {string} cityName 
     * @returns {void}
     */
    setEmployeesMode(cityName) {
        this.ns.corporation.getConstants().employeePositions
        this.removeAssignedEmployees(cityName);
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        let positions = {};
        let positionsNames = this.ns.corporation.getConstants().employeePositions;
        positionsNames.splice(positionsNames.indexOf("Unassigned"), 1);
        positionsNames.splice(positionsNames.indexOf("Intern"), 1);
        for (let positionName of positionsNames) {
            positions[positionName] = 0;
        }
        let perPosition = 0;
        let research = 0;
        let remainderPosition = "Management";

        let developing = false;
        if (this.industryData.makesProducts) {
            for (let productName of this.division.products) {
                let product = this.ns.corporation.getProduct(this.division.name, cityName, productName);
                if (product.developmentProgress < 100) {
                    developing = true;
                }
            }
        }

        // Developing product mode
        if (developing) {
            positionsNames.splice(positionsNames.indexOf("Business"), 1);
            positionsNames.splice(positionsNames.indexOf("Management"), 1);
            positionsNames.splice(positionsNames.indexOf("Research & Development"), 1);
            perPosition = Math.trunc(office.numEmployees / 2);
            remainderPosition = "Engineer";
        }
        // Production mode
        else if (this.researchManager.isAllUnlocked() || office.numEmployees < 8) {
            if (office.numEmployees === 3) {
                // Set 1 per position if only 3 employees, removing business
                perPosition = 1;
                positionsNames.splice(positionsNames.indexOf("Business"), 1);
                positionsNames.splice(positionsNames.indexOf("Management"), 1);
            } else if (office.numEmployees === 4) {
                perPosition = 1;
                positionsNames.splice(positionsNames.indexOf("Business"), 1);
            } else {
                perPosition = Math.trunc(office.numEmployees / 5);
            }
        }
        // Research mode
        else {
            // Define 33% for research if office is > 8
            research = Math.trunc(office.numEmployees / 3);
            perPosition = Math.trunc((office.numEmployees - research) / 4);
            positions["Research & Development"] = research;
        }

        let total = 0;
        for (let positionName of positionsNames) {
            if (positions[positionName] == 0) {
                positions[positionName] = perPosition;
                total += 1;
            }
        }
        // Get remainder for management
        let remainder = Math.max(0, (office.numEmployees - research) - (perPosition * total));
        positions[remainderPosition] += remainder;
        for (let positionName in positions) {
            this.ns.corporation.setAutoJobAssignment(this.division.name, cityName, positionName, positions[positionName]);
        }
    }

    /**
     * Manager employees happiness
     * @param {string} cityName 
     */
    manageEmployeesHappiness(cityName) {
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        if (office.avgMorale <= office.maxMorale * 0.9) {
            let partyMult = office.maxMorale / office.avgMorale;
            let costPerEmployee = (partyMult * 1e7) - 1;
            this.ns.corporation.throwParty(this.division.name, cityName, costPerEmployee);
        }
        if (office.avgEnergy <= office.maxEnergy - 2) {
            this.ns.corporation.buyTea(this.division.name, cityName);
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["max", 0],
        ["support", false]
    ]);
    ns.print("Managing employees...");
    let employeesManager = new EmployeesManager(ns, cmd.divisionName, cmd.support);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!employeesManager.inCity(cityName)) {
            continue;
        }
        employeesManager.manageEmployeesHappiness(cityName);
        employeesManager.upgradeOffice(cityName, cmd.max);
        if (cmd.max === 0 || (cmd.max > 0 && ns.corporation.getOffice(cmd.divisionName, cityName).numEmployees < cmd.max))
            employeesManager.hireEmployees(cityName);
        employeesManager.setEmployeesMode(cityName);
    }
}