const FLAGS = [
    ["faction", null]
];

/** @param {NS} ns  */
export async function main(ns) {
    let cmd = ns.flags(FLAGS);
    if (!cmd.faction)
        ns.exit();
    while (true) {
        let cost = ns.singularity.getAugmentationPrice("NeuroFlux Governor");
        if (cost < ns.getPlayer().money) {
            ns.singularity.purchaseAugmentation(cmd.faction, "NeuroFlux Governor");
            await ns.sleep(200);
        } else {
            ns.exit();
        }
    }
}

export function autocomplete(data, args) {
    if (args[args.length - 1] === "--faction") {
        return Object.values(data.enums.FactionName).map(x => "\"" + x + "\"");
    }
    return FLAGS.map(x => "--" + x[0]);
}