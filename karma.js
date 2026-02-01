// File: karma.js

/** @param {NS} ns */
export async function main(ns) {
    let karma = ns.heart.break();
    ns.tprint("Your karma is " + ns.formatNumber(karma));
    let player = ns.getPlayer();
    ns.tprint("People killed: " + player.numPeopleKilled);
}