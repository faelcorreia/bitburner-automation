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
    ["start", false]
];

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

    if (!cmd || (!cmd.tasks && !cmd.start)) {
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
    if (cmd.start && ns.gang.inGang()) {
        utils.killOthers();
        ns.tprint("Gang manager started");
        // Balanced task names for default
        let taskNames = ["Mug People", "Strongarm Civilians", "Armed Robbery"];
        let defaultTaskIndex = 0;
        let oldMaxPowerEnemy = 0;
        let oldPower = 0;
        let gainTerritoryCheck = 100;
        while (true) {
            let shouldClash = false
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
                if (result &&
                    result.agi >= 2 &&
                    result.def >= 2 &&
                    result.dex >= 2 &&
                    result.str >= 2) {
                    // Ascending if doubling
                    ns.gang.ascendMember(memberName);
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
                    let maxPowerEnemyName = null;
                    let maxPowerEnemy = 0;
                    for (let enemyName in ns.gang.getOtherGangInformation()) {
                        if (enemyName === ns.gang.getGangInformation().faction)
                            continue;
                        let enemy = ns.gang.getOtherGangInformation()[enemyName];
                        if (enemy.power > maxPowerEnemy) {
                            maxPowerEnemy = enemy.power;
                            maxPowerEnemyName = enemyName;
                        }
                    }

                    // Checks if power gain is enough for territory gain
                    let powerGain = ns.gang.getGangInformation().power - oldPower;
                    if (oldPower !== 0 && powerGain !== 0) {
                        let enemyPowerGain = maxPowerEnemy - oldMaxPowerEnemy;
                        if (enemyPowerGain > 0 && powerGain / enemyPowerGain < 10) {
                            ns.tprint(`${powerGain} / ${enemyPowerGain} / ${powerGain / enemyPowerGain}`);
                            gainTerritoryCheck = 0;
                        }
                    }

                    oldPower = ns.gang.getGangInformation().power;
                    oldMaxPowerEnemy = maxPowerEnemy;

                    if (gainTerritoryCheck === 100) {
                        shouldClash = true;
                        // If territory is not 100%, go to Territory Warfare                    
                        defaultTaskName = "Territory Warfare";
                        for (let enemyName in ns.gang.getOtherGangInformation()) {
                            if (ns.gang.getChanceToWinClash(enemyName) < 0.8) {
                                if (enemyName === ns.gang.getGangInformation().faction)
                                    continue;
                                shouldClash = false;
                                break;
                            }
                        }
                    } else {
                        gainTerritoryCheck += 1;
                    }
                }
            }

            for (let memberName of memberNames) {
                let taskName = defaultTaskName;
                let member = ns.gang.getMemberInformation(memberName);
                let factor = 1;
                if (member.agi < 80 * member.agi_asc_mult ** factor ||
                    member.def < 80 * member.def_asc_mult ** factor ||
                    member.dex < 80 * member.dex_asc_mult ** factor ||
                    member.str < 80 * member.str_asc_mult ** factor) {
                    ns.tprint(80 * member.dex_asc_mult ** factor);
                    // Training to achieve minimum stats
                    taskName = "Train Combat";
                }
                else if (memberNames.length < 12) {
                    if (
                        member.agi_asc_mult >= 4 &&
                        member.def_asc_mult >= 4 &&
                        member.dex_asc_mult >= 4 &&
                        member.str_asc_mult >= 4) {
                        // If two ascensions, start terrorism
                        taskName = "Terrorism";
                    }
                }

                if (ns.gang.getGangInformation().wantedPenalty < 0.90 && ns.gang.getGangInformation().wantedLevel > 1) {
                    // Task to reduce wanted level
                    taskName = "Vigilante Justice";
                }

                ns.gang.setMemberTask(memberName, taskName);
            }
            // If chance of win every other gang is >= 80%, clash
            ns.gang.setTerritoryWarfare(shouldClash);

            //===========EQUIPMENTS===========
            for (let memberName of ns.gang.getMemberNames()) {
                let member = ns.gang.getMemberInformation(memberName);
                for (let equipmentName of ns.gang.getEquipmentNames()) {
                    // Skipping hacking augs
                    if (HACKING_AUGS.includes(equipmentName)) {
                        //continue;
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
                        else if (!HACKING_EQUIPS_TYPES.includes(equipmentType)) {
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