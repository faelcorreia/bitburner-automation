import { UI } from "lib/ui";
import { Utils } from "lib/utils";

const COMBAT_GANG_NAMES = [
    "Punch Line",
    "Knuckle Sandwich",
    "Beef Cake",
    "Savage Cabbage",
    "Bone Crusher",
    "Wrecking Ball",
    "General Grievous",
    "Meat Shield",
    "Captain Crunch",
    "Iron Jaw",
    "Skull Basher",
    "Tank Top"
];

const HACKING_AUGS = [
    "BitWire",
    "Neuralstimulator",
    "DataJack"
];

const HACKING_EQUIPS_TYPES = [
    "Rootkit"
];

const FLAGS = [
    ["tasks", false],
    ["start", false],
    ["force", false]
];

const ASCEND_MULTIPLIER = 1.5;

const DEFAULT_WANTED_PENALTY = 0.9;

/**
 * Returns wanted penalty based on respect and wanted level
 * @param {number} respect 
 * @param {number} wantedLevel 
 * @returns {number}
 */
function calculateWantedPenalty(respect, wantedLevel) {
    return respect / (respect + wantedLevel);
}

/**
 * Preview the wanted penalty change if taskName is chose
 * @param {NS} ns 
 * @param {string} taskName 
 * @returns {number}
 */
function previewWantedPenaltyChange(ns, taskName) {
    let task = ns.gang.getTaskStats(taskName);
    let futureWantedLevel = ns.gang.getGangInformation().wantedLevel + task.baseWanted;
    let actualWantedPenalty = ns.gang.getGangInformation().wantedPenalty;
    let futureWantedPenalty = calculateWantedPenalty(ns.gang.getGangInformation().respect, futureWantedLevel);
    return actualWantedPenalty - futureWantedPenalty;
}

/** @param {NS} ns  */
export async function main(ns) {
    let utils = new Utils(ns);
    ns.tprint(UI.generateBanner(ns, "GANG"));

    let cmd;
    try {
        cmd = ns.flags(FLAGS);
    }
    catch (e) {
        cmd = null;
    }

    if (!cmd || (!cmd.tasks && !cmd.start && !cmd.force)) {
        ns.tprint(`Allowed option: ${FLAGS.map(x => `--${x[0]}`).join(", ")}`);
        ns.exit();
    }

    if (cmd.tasks) {
        let header = ["NAME", "DIFFICULTY", "RESPECT", "MONEY", "WANTED", "AGI", "DEF", "DEX", "STR", "CHR"];
        let tableData = [header];
        for (let taskName of ns.gang.getTaskNames()) {
            if (taskName === "Unassigned")
                continue;
            let task = ns.gang.getTaskStats(taskName);
            tableData.push([
                taskName,
                task.difficulty,
                task.baseRespect,
                task.baseMoney,
                task.baseWanted,
                task.agiWeight,
                task.defWeight,
                task.dexWeight,
                task.strWeight,
                task.chaWeight
            ])
        }
        ns.tprint(`\n${UI.generateTableView(tableData)}`);
    }

    if (cmd.force) {
        while (ns.gang.getGangInformation().wantedLevel > 1) {
            for (let memberName of ns.gang.getMemberNames()) {
                ns.gang.setMemberTask(memberName, "Vigilante Justice");
            }
            await ns.gang.nextUpdate();
        }
        for (let memberName of ns.gang.getMemberNames()) {
            if (ns.gang.ascendMember(memberName)) {
                ns.tprint(`Ascended ${memberName}`);
            }
        }
    }
    if (cmd.start) {
        if (!ns.gang.inGang()) {
            ns.tprint("Not in a gang");
            ns.exit();
        }
        utils.killOthers();
        ns.tprint("Gang manager started");
        // Balanced task names for default
        let taskNames = ["Mug People", "Strongarm Civilians", "Armed Robbery"];
        let defaultTaskIndex = 0;
        let oldMaxPowerEnemy = 0;
        let oldPower = 0;
        let gainTerritoryCheck = 100;
        let wantedPenaltyTarget = DEFAULT_WANTED_PENALTY;
        while (true) {
            let shouldClash = false;
            //===========RECRUITING===========
            while (ns.gang.canRecruitMember()) {
                let possibleNames = [...COMBAT_GANG_NAMES.filter((a) => !ns.gang.getMemberNames().includes(a))]
                let name = possibleNames[0];
                ns.gang.recruitMember(name)
            }

            //===========ASCENDING===========
            let memberNames = ns.gang.getMemberNames();
            for (let memberName of memberNames) {
                let result = ns.gang.getAscensionResult(memberName);
                if (result) {
                    let ascensionAvg = (result.hack + result.str + result.def + result.dex + result.agi + result.cha) / 6;
                    if (ascensionAvg >= ASCEND_MULTIPLIER) {
                        // Ascending if multiplier is met
                        ns.gang.ascendMember(memberName);
                    }
                }
            }

            //===========TASKS===========
            // Initial task
            let defaultTaskName = taskNames[defaultTaskIndex];
            if (ns.gang.getMemberNames().length === 12) {
                // Default task for 12 members
                defaultTaskName = "Human Trafficking";
                if (ns.gang.getGangInformation().territory < 1) {
                    // Get information about power gain
                    let maxPowerEnemy = 0;
                    for (let enemyName in ns.gang.getOtherGangInformation()) {
                        if (enemyName === ns.gang.getGangInformation().faction)
                            continue;
                        let enemy = ns.gang.getOtherGangInformation()[enemyName];
                        if (enemy.power > maxPowerEnemy) {
                            maxPowerEnemy = enemy.power;
                        }
                    }

                    // Checks if power gain is enough for territory gain
                    let powerGain = ns.gang.getGangInformation().power - oldPower;
                    if (oldPower !== 0 && powerGain !== 0) {
                        let enemyPowerGain = maxPowerEnemy - oldMaxPowerEnemy;
                        if (enemyPowerGain > 0 && powerGain / enemyPowerGain < 10) {
                            gainTerritoryCheck = 0;
                        }
                    }

                    oldPower = ns.gang.getGangInformation().power;
                    oldMaxPowerEnemy = maxPowerEnemy;

                    let minWinClash = 1;
                    for (let enemyName in ns.gang.getOtherGangInformation()) {
                        if (enemyName === ns.gang.getGangInformation().faction)
                            continue;
                        if (ns.gang.getChanceToWinClash(enemyName) < minWinClash) {
                            minWinClash = ns.gang.getChanceToWinClash(enemyName);
                        }
                    }

                    if (gainTerritoryCheck === 100 && minWinClash < 0.99) {
                        // If territory is not 100%, go to Territory Warfare                    
                        defaultTaskName = "Territory Warfare";
                    } else {
                        gainTerritoryCheck += 1;
                    }

                    //===========CLASH===========
                    // If chance of win every other gang is >= 80%, clash
                    if (minWinClash >= 0.8) {
                        shouldClash = true;
                    }
                }
            }

            for (let memberName of memberNames) {
                let taskName = defaultTaskName;
                let member = ns.gang.getMemberInformation(memberName);
                let factor = 1;

                if (memberNames.length < 12) {
                    if (
                        member.agi_asc_mult >= ASCEND_MULTIPLIER ** 2 &&
                        member.def_asc_mult >= ASCEND_MULTIPLIER ** 2 &&
                        member.dex_asc_mult >= ASCEND_MULTIPLIER ** 2 &&
                        member.str_asc_mult >= ASCEND_MULTIPLIER ** 2) {
                        // If two ascensions, start terrorism
                        let change = previewWantedPenaltyChange(ns, "Terrorism");
                        if (change < 0.001) {
                            taskName = "Terrorism";
                        }
                    }
                }

                if (ns.gang.getGangInformation().wantedPenalty < wantedPenaltyTarget && ns.gang.getGangInformation().wantedLevel > 1) {
                    taskName = "Vigilante Justice";
                    wantedPenaltyTarget = 1;
                } else {
                    wantedPenaltyTarget = DEFAULT_WANTED_PENALTY;
                }

                if (member.agi < 80 * member.agi_asc_mult ** factor ||
                    member.def < 80 * member.def_asc_mult ** factor ||
                    member.dex < 80 * member.dex_asc_mult ** factor ||
                    member.str < 80 * member.str_asc_mult ** factor) {
                    // Training to achieve minimum stats
                    taskName = "Train Combat";
                }

                ns.gang.setMemberTask(memberName, taskName);
            }

            ns.gang.setTerritoryWarfare(shouldClash);

            //===========EQUIPMENTS===========
            for (let memberName of ns.gang.getMemberNames()) {
                let member = ns.gang.getMemberInformation(memberName);
                for (let equipmentName of ns.gang.getEquipmentNames()) {
                    // Skipping hacking augs
                    if (HACKING_AUGS.includes(equipmentName) && ns.gang.getGangInformation().territory < 1) {
                        continue;
                    }
                    let cost = ns.gang.getEquipmentCost(equipmentName);
                    if (cost < ns.getPlayer().money) {
                        let equipmentType = ns.gang.getEquipmentType(equipmentName);
                        if (equipmentType === "Augmentation") {
                            if (!member.augmentations.includes(equipmentName)) {
                                ns.gang.purchaseEquipment(memberName, equipmentName);
                            }
                        }
                        // Skipping hacking equips
                        else if (HACKING_EQUIPS_TYPES.includes(equipmentType) && ns.gang.getGangInformation().territory < 1) {
                            continue;
                        }
                        else if (!member.upgrades.includes(equipmentName)) {
                            ns.gang.purchaseEquipment(memberName, equipmentName);
                        }
                    }
                }
            }
            await ns.gang.nextUpdate();
        }
    }
}

export function autocomplete() {
    return FLAGS.map(x => `--${x[0]}`)
}