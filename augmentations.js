import { SingularityFactions } from "core/singularity/factions";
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
    let singularityFactions = new SingularityFactions(ns);
    const header = ["AUG", "STATUS", "FACTIONS", "REP", "PRICE", ...argStats.map(s => s.toUpperCase())];
    let tableData = [header];
    let augsObj = {};

    let factions = singularityFactions.getFactions();
    for (let faction of factions) {
        let augs = singularityFactions.getAugmentations(faction.name);
        for (let aug of augs) {
            if (aug.name === "NeuroFlux Governor") {
                continue;
            }
            let equalsToOne = 0;
            for (let argStat of argStats) {
                if (aug.stats[argStat] == 1) {
                    equalsToOne++;
                }
            }
            if (equalsToOne == argStats.length) {
                continue;
            }
            for (let argStat of argStats) {
                if (augsObj[aug]) {
                    if (!augsObj[aug].factions.includes(faction.name)) {
                        augsObj[aug].factions.push(faction.name);
                    }
                    if (!(augsObj[aug].stats.length == argStats.length)) {
                        augsObj[aug].stats.push(aug.stats[argStat]);
                    }
                    continue;
                }
                let augStatus = aug.owned ? UI.styleText("OWNED", { color: "green", bold: true }) : UI.styleText("NOT OWNED", { color: "red", bold: true });
                augsObj[aug.name] = {
                    status: augStatus,
                    rep: aug.rep,
                    price: aug.price,
                    factions: [faction.name],
                    stats: [aug.stats[argStat]],
                };
            }
        }
    }
    for (let aug in augsObj) {
        let row = [
            UI.styleText(aug, { color: "cyan", bold: true }),
            augsObj[aug].status,
            augsObj[aug].factions.join("\n"),
            ns.formatNumber(augsObj[aug].rep),
            ns.formatNumber(augsObj[aug].price),
            ...(augsObj[aug].stats.map(s => ns.formatPercent(s))),
            augsObj[aug].stats[augsObj[aug].stats.length - 1]
        ];
        tableData.push(row);
    }

    tableData = utils.sortTableByColumn(tableData, tableData[1].length - 1, (a, b) => a - b);
    ns.tprint("\n" + UI.generateTableView(tableData));
}

export function autocomplete(data, args) {
    if (args[args.length - 1] == "--stat" || (args[args.length - 2] == "--stat" && !ALLOWED_STATS.includes(args[args.length - 1])))
        return ALLOWED_STATS;
    return FLAGS.map(x => "--" + x[0]);
}