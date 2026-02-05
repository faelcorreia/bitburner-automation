import { UI } from "lib/ui";
import { Utils } from "lib/utils";
/**
 * 
 * @param {NS} ns 
 */

const FLAGS = [
    ["stat", "faction_rep"]
];

const ALLOWED_STATS = [
    "hacking_chance",
    "hacking_speed",
    "hacking_money",
    "hacking_grow",
    "hacking",
    "hacking_exp",
    "strength",
    "strength_exp",
    "defense",
    "defense_exp",
    "dexterity",
    "dexterity_exp",
    "agility",
    "agility_exp",
    "charisma",
    "charisma_exp",
    "hacknode_money",
    "hacknode_purchase_cost",
    "hacknode_ram_cost",
    "hacknode_core_cost",
    "hacknode_level_cost",
    "company_rep",
    "faction_rep",
    "work_money",
    "crime_success",
    "crime_money",
    "bladeburner_max_stamina",
    "bladeburner_stamina_gain",
    "bladeburner_analysis",
    "bladeburner_success_chance"
];

export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "AUGS"));
    let utils = new Utils(ns);

    let cmd = ns.flags(FLAGS);
    let stat = cmd.stat;

    if (!ALLOWED_STATS.includes(stat)) {
        ns.tprint("Invalid stat specified. Allowed stats are: " + ALLOWED_STATS.join(", "));
        return;
    }

    const header = ["AUG", "STATUS", stat.toUpperCase()];
    let tableData = [header];
    let augsSeen = new Set();

    for (let factionName in ns.enums.FactionName) {
        factionName = ns.enums.FactionName[factionName];
        let augs = ns.singularity.getAugmentationsFromFaction(factionName);
        for (let aug of augs) {
            let stats = ns.singularity.getAugmentationStats(aug);
            if (stats[stat] <= 1) {
                continue;
            }
            if (augsSeen.has(aug)) {
                continue;
            }
            augsSeen.add(aug);
            let augStatus = ns.singularity.getOwnedAugmentations().includes(aug) ? "OWNED" : "NOT OWNED";
            let row = [aug, augStatus, ns.formatPercent(stats[stat])];
            tableData.push(row);
        }
    }
    tableData = utils.sortTableByColumn(tableData, 2, true);
    ns.tprint("\n" + UI.generateMarkdownTable(tableData));
}

export function autocomplete(data, args) {
    if (args[args.length - 1] == "--stat" || (args[args.length - 2] == "--stat" && !ALLOWED_STATS.includes(args[args.length - 1])))
        return ALLOWED_STATS;
    return FLAGS.map(x => "--" + x[0]);
}