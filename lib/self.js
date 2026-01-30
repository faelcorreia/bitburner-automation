// File: self.js

/** @param {NS} ns */
export async function main(ns) {
    if (ns.args.length != 1) {
        ns.exit();
    }
    let target = ns.args[0];

    while (true) {
        await ns.sleep(Math.random() * 10000);
        if (ns.getServerMoneyAvailable(target) < ns.getServerMaxMoney(target)) {
            await ns.grow(target);
        } else if (ns.getServerSecurityLevel(target) > ns.getServerMinSecurityLevel(target)) {
            await ns.weaken(target);
        } else {
            await ns.hack(target);
        }
    }
}