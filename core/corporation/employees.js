import { Division } from "core/corporation/division";
import * as Config from "config/config";

class EmployeesManager extends Division {
    /**
     * @param {NS} ns 
     * @param {string} divisionName
     * @param {boolean} supportDivision 
     */
    constructor(ns, divisionName, supportDivision) {
        super(ns, divisionName);
        this.supportDivision = supportDivision;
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
     */
    upgradeOffice(cityName) {
        let corporation = this.ns.corporation.getCorporation();
        if (!this.supportDivision) {
            // Upgrade office to size
            let office = this.ns.corporation.getOffice(this.division.name, cityName);
            let budget = (corporation.funds * 0.01) / corporation.divisions.length * 6;
            // Calculate upgrade cost
            let upgradeCost = this.ns.corporation.getConstants().officeSizeUpgradeCostBase * ((1.09 ** (office.size + 1 / 3) - 1.09 ** (office.size / 3)) / 0.09);
            if (upgradeCost < budget) {
                this.ns.corporation.upgradeOfficeSize(this.division.name, cityName, office.size + 1);
            }
        }
    }

    /**
     * Assign employees based on the mode
     * @param {string} mode 
     * @param {string} cityName 
     * @returns {void}
     */
    setEmployeesMode(mode, cityName) {
        this.ns.corporation.getConstants().employeePositions
        if (!Object.values(Config.CORPORATION_MODES).includes(mode))
            return;
        this.removeAssignedEmployees(cityName);
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        if (mode === Config.CORPORATION_MODES.RESEARCH) {
            this.ns.corporation.setAutoJobAssignment(this.division.name, cityName, "Research & Development", office.numEmployees);
        }
        if (mode === Config.CORPORATION_MODES.PRODUCTION) {
            let positions = {};
            let positionsNames = this.ns.corporation.getConstants().employeePositions;
            positionsNames.splice(positionsNames.indexOf("Unassigned"), 1);
            for (let positionName of positionsNames) {
                positions[positionName] = 0;
            }
            if (office.numEmployees === 3) {
                positions["Operations"] = 1;
                positions["Engineer"] = 1;
                positions["Management"] = 1;
            } else {
                let perPosition = Math.trunc(office.numEmployees / 4);
                let remainder = office.numEmployees - (perPosition * 4);
                positionsNames.splice(positionsNames.indexOf("Research & Development"), 1);
                positionsNames.splice(positionsNames.indexOf("Intern"), 1);
                for (let positionName of positionsNames) {
                    positions[positionName] = perPosition;
                }
                positions["Management"] += remainder;
            }
            for (let positionName in positions) {
                this.ns.corporation.setAutoJobAssignment(this.division.name, cityName, positionName, positions[positionName]);
            }
        }
    }

    /**
     * Manager employees happiness
     * @param {string} cityName 
     */
    manageEmployeesHappiness(cityName) {
        let office = this.ns.corporation.getOffice(this.division.name, cityName);
        if (office.avgMorale * 0.9 < office.maxMorale) {
            let partyMult = office.maxMorale / office.avgMorale;
            let costPerEmployee = (partyMult * 1e7) - 1;
            this.ns.corporation.throwParty(this.division.name, cityName, costPerEmployee);
        }
        if (office.avgEnergy * 0.9 < office.maxEnergy) {
            this.ns.corporation.buyTea(this.division.name, cityName);
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["mode", null],
        ["support", true]
    ]);

    ns.print("Managing employees...");
    let employeesManager = new EmployeesManager(ns, cmd.divisionName, cmd.support);
    for (let i in ns.enums.CityName) {
        let cityName = ns.enums.CityName[i];
        if (!employeesManager.inCity(cityName)) {
            continue;
        }
        employeesManager.manageEmployeesHappiness(cityName);
        employeesManager.upgradeOffice(cityName);
        employeesManager.hireEmployees(cityName);
        employeesManager.setEmployeesMode(cmd.mode, cityName);
    }
}