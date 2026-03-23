/** @param {NS} ns */
export async function main(ns) {
    ns.exec("hwgw.js", "home");
    ns.exec("gang.js", "home", 1, "--start");
    ns.exec("investor.js", "home", 1, "--start")
}