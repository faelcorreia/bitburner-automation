/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["target", null]
    ])
    let target = cmd.target;

    while (true) {
        if (ns.getServerMoneyAvailable(target) < ns.getServerMaxMoney(target)) {
            await ns.grow(target);
        } else if (ns.getServerSecurityLevel(target) > ns.getServerMinSecurityLevel(target)) {
            await ns.weaken(target);
        } else {
            await ns.hack(target);
        }
    }
}