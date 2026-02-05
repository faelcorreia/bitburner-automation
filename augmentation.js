import { UI } from "lib/ui";
import { Utils } from "lib/utils";
/**
 * 
 * @param {NS} ns 
 */

const FLAGS = [
    ["stat", ["faction_rep"]]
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
    "hacknet_node_money",
    "hacknet_node_purchase_cost",
    "hacknet_node_ram_cost",
    "hacknet_node_core_cost",
    "hacknet_node_level_cost",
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

/** @param {NS} ns  */
export async function main(ns) {
    ns.tprint(UI.generateBanner(ns, "AUGS"));
    let utils = new Utils(ns);

    let cmd = ns.flags(FLAGS);
    let argStats = cmd.stat;

    for (let stat of argStats) {
        if (!ALLOWED_STATS.includes(stat)) {
            ns.tprint("Invalid stat specified. Allowed stats are: " + ALLOWED_STATS.join(", "));
            ns.exit();
        }
    }
    const header = ["AUG", "STATUS", "FACTIONS", "REP", "PRICE", ...argStats.map(s => s.toUpperCase())];
    let tableData = [header];
    let augsObj = {};

    let factions = Object.keys(ns.enums.FactionName).sort();
    for (let factionName of factions) {
        factionName = ns.enums.FactionName[factionName];
        let augs = ns.singularity.getAugmentationsFromFaction(factionName);
        for (let aug of augs) {
            if (aug === "NeuroFlux Governor") {
                continue;
            }
            let stats = ns.singularity.getAugmentationStats(aug);
            let equalsToOne = 0;
            for (let argStat of argStats) {
                if (stats[argStat] == 1) {
                    equalsToOne++;
                }
            }
            if (equalsToOne == argStats.length) {
                continue;
            }
            for (let argStat of argStats) {
                if (augsObj[aug]) {
                    if (!augsObj[aug].factions.includes(factionName)) {
                        augsObj[aug].factions.push(factionName);
                    }
                    if (!(augsObj[aug].stats.length == argStats.length)) {
                        augsObj[aug].stats.push(stats[argStat]);
                    }
                    continue;
                }
                let augStatus = ns.singularity.getOwnedAugmentations().includes(aug) ? UI.styleText("OWNED", { color: "green", bold: true }) : UI.styleText("NOT OWNED", { color: "red", bold: true });
                augsObj[aug] = {
                    status: augStatus,
                    rep: ns.singularity.getAugmentationRepReq(aug),
                    price: ns.singularity.getAugmentationPrice(aug),
                    factions: [factionName],
                    stats: [stats[argStat]],
                };
            }
        }
    }
    for (let aug in augsObj) {
        let row = [
            UI.styleText(aug, { bold: true }),
            augsObj[aug].status,
            augsObj[aug].factions.join("\n"),
            ns.formatNumber(augsObj[aug].rep),
            ns.formatNumber(augsObj[aug].price),
            ...(augsObj[aug].stats.map(s => ns.formatPercent(s))),
            augsObj[aug].stats[augsObj[aug].stats.length - 1]
        ];
        tableData.push(row);
    }

    tableData = utils.sortTableByColumn(tableData, tableData[1].length - 1, true);
    ns.tprint("\n" + UI.generateTableView(tableData));
}

export function autocomplete(data, args) {
    if (args[args.length - 1] == "--stat" || (args[args.length - 2] == "--stat" && !ALLOWED_STATS.includes(args[args.length - 1])))
        return ALLOWED_STATS;
    return FLAGS.map(x => "--" + x[0]);
}