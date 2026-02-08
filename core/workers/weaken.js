/** @param {NS} ns */
export async function main(ns) {
    let cmd = ns.flags([
        ["target", null],
        ["delay", 0],
        ["phase", null],
        ["port", 0],
        ["id", null]
    ]);

    let start = Date.now();
    await ns.weaken(cmd.target, { additionalMsec: cmd.delay });
    let end = Date.now();

    let data = {
        target: cmd.target,
        phase: cmd.phase,
        id: cmd.id,
        time: end - start
    }
    let written = false;
    while (!written) {
        written = ns.tryWritePort(cmd.port, data);
        await ns.sleep(200);
    }
}