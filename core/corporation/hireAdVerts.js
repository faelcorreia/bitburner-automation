/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["divisionName", null],
        ["max", 0]
    ]);

    ns.print("Checking AdVerts...");
    let division = ns.corporation.getDivision(cmd.divisionName);
    if (division.numAdVerts < cmd.max) {
        for (let i = 0; i < cmd.max - division.numAdVerts; i++) {
            ns.corporation.hireAdVert(cmd.divisionName);
            ns.print("AdVert hired");
        }
    }
}