import { Network } from "core/network";
import { UI } from "lib/ui";
import { Utils } from "lib/utils";

const FLAGS = [
    ["view", false],
    ["solve", false],
    ["type", null]
]

class ContractSolver {
    /** @param {NS} ns  */
    constructor(ns) {
        this.ns = ns;
        this.solutions = {
            /**
             * @param {number[]} values
             * @returns {number} 
             */
            "Algorithmic Stock Trader I": function (values) {
                let maxProfit = Number.NEGATIVE_INFINITY;
                for (let i = 0; i < values.length; i++) {
                    for (let j = i + 1; j < values.length; j++) {
                        let profit = values[j] - values[i];
                        if (profit > maxProfit) {
                            maxProfit = profit;
                        }
                    }
                }
                return maxProfit;
            },

            /**
             * @param {number[]} prices 
             * @returns {number} 
             */
            "Algorithmic Stock Trader II": function (prices) {
                let position = -1;
                let profit = 0;
                for (let i = 0; i < prices.length; i++) {
                    if (position !== -1) {
                        // Sells if next price is less than actual or is the last price
                        if ((i + 1 < prices.length && prices[i + 1] < prices[i]) || i + 1 === prices.length) {
                            profit += prices[i] - prices[position];
                            position = -1;
                        }
                    } else {
                        // Buys if next price is great than actual
                        if (i + 1 < prices.length && prices[i + 1] > prices[i]) {
                            position = i;
                        }
                    }
                }
                return profit;
            },

            /**
             * @param {number[]} array
             * @returns {number} 
             */
            "Array Jumping Game": function (array) {
                function jump(i) {
                    let n = array[i];
                    if (i + n >= array.length - 1) {
                        return true;
                    }
                    if (n === 0) {
                        return false;
                    }
                    for (let j = i + 1; j <= i + n && j < array.length; j++) {
                        if (jump(j)) {
                            return true;
                        }
                    }
                    return false;
                }
                return jump(0) ? 1 : 0;
            },

            /**
             * @param {number[]} array
             * @returns {number} 
             */
            "Array Jumping Game II": function (array) {
                let min = 0;
                function jump(i, total) {
                    let n = array[i];
                    if (i + n >= array.length - 1) {
                        if (min === 0 || total + 1 < min) {
                            min = total + 1;
                        }
                    }
                    if (n !== 0) {
                        for (let j = i + 1; j <= i + n && j < array.length; j++) {
                            jump(j, total + 1);
                        }
                    }
                }
                jump(0, 0);
                return min;
            },

            /**
             * @param {string} input 
             * @returns {string}
             */
            "Compression I: RLE Compression": function (input) {
                let currentChar = input[0], run = 0;
                let compressed = "";
                for (let i = 0; i <= input.length; i++) {
                    let ch = input[i];
                    if (currentChar !== ch || run == 9) {
                        compressed += `${run}${currentChar}`;
                        currentChar = ch;
                        run = 1;
                    } else {
                        run += 1;
                    }
                }
                return compressed;
            },

            /**
             * @param {string} compressed 
             * @returns {string}
             */
            "Compression II: LZ Decompression": function (compressed) {
                let uncompressed = "";
                let chunkType1 = true;
                for (let i = 0; i < compressed.length;) {
                    let L = parseInt(compressed.charAt(i));
                    if (L !== 0) {
                        if (chunkType1) {
                            uncompressed += compressed.substring(i + 1, i + 1 + L);
                            i = i + 1 + L;
                        } else {
                            let X = compressed.charAt(i + 1);
                            X = parseInt(X);
                            for (let j = 0; j < L; j++) {
                                uncompressed += uncompressed[uncompressed.length - X];
                            }
                            i += 2;
                        }
                    } else {
                        i += 1;
                    }
                    chunkType1 = !chunkType1;
                }
                return uncompressed;
            },

            /**
             * @param {[]} input 
             * @returns {string}
             */
            "Encryption I: Caesar Cipher": function (input) {
                /** @type {string} */
                let plain_text = input[0];
                /** @type {number} */
                let key = input[1];
                let first = 'A'.charCodeAt(0);
                let last = 'Z'.charCodeAt(0);
                let cipher_text = "";
                for (let i = 0; i < plain_text.length; i++) {
                    if (plain_text[i] === " ")
                        cipher_text += " ";
                    else {
                        let ch = plain_text.charCodeAt(i);
                        let c_ch = ch - key;
                        if (c_ch < first) {
                            c_ch = last - ((first - c_ch) - 1)
                        }
                        cipher_text += String.fromCharCode(c_ch)
                    }
                }
                return cipher_text;
            },

            /**
             * @param {[]} input
             * @returns {string} 
             */
            "Encryption II: Vigenère Cipher": function (input) {
                let plain_text = input[0];
                let keyword = input[1];

                let start = 'A'.charCodeAt(0);
                let end = 'Z'.charCodeAt(0);

                /**
                 * @param {number} ch 
                 * @param {number} k 
                 */
                function cipher(ch, k) {
                    k = k - start;
                    let _c = (ch + k) % (end + 1);
                    _c = _c < start ? start + _c : _c;
                    return String.fromCharCode(_c);
                }

                let cipher_text = "";
                for (let i = 0; i < plain_text.length; i++) {
                    cipher_text += cipher(plain_text.charCodeAt(i), keyword.charCodeAt(i % keyword.length));
                }
                return cipher_text;
            },

            /**
             * @param {[]} input 
             * @returns {string[]}
             */
            "Find All Valid Math Expressions": function (input) {
                let value = input[0];
                let total = input[1];

                /**
                 * @param {string} digits
                 * @param {number} target  
                 */
                function findExpressions(digits, target) {
                    const solutions = [];

                    function dfs(index, expression, value, last) {
                        if (index === digits.length) {
                            if (value === target) solutions.push(expression);
                            return;
                        }
                        for (let len = 1; len <= digits.length - index; len++) {
                            const str = digits.slice(index, index + len);
                            if (str.length > 1 && str[0] === '0') break; // leading zero
                            const num = parseInt(str);
                            if (index === 0) {
                                dfs(index + len, str, num, num);
                            } else {
                                dfs(index + len, expression + '+' + str, value + num, num);
                                dfs(index + len, expression + '-' + str, value - num, -num);
                                dfs(index + len, expression + '*' + str, value - last + last * num, last * num);
                            }
                        }
                    }

                    dfs(0, '', 0, 0);
                    return solutions;
                }
                let solutions = findExpressions(value, total);
                return solutions;
            },

            /**
             * @param {number} value 
             */
            "Find Largest Prime Factor": function (value) {
                let largest;
                for (let factor = 2; factor <= Math.sqrt(value); factor++) {
                    if (value % factor === 0) {
                        while (value % factor === 0) {
                            value /= factor;
                        }
                        largest = factor;
                        console.log(largest);
                    }
                }
                if (value > 1) {
                    largest = value;
                }
                return largest;
            },

            /**
             * @param {string} input 
             */
            "Generate IP Addresses": function (input) {
                /** @param {string} ip  */
                function isIP(ip) {
                    let octets = ip.split(".");
                    if (octets.length !== 4)
                        return false;
                    for (let octet of octets) {
                        if (octet.length > 1 && octet[0] === "0")
                            return false;
                        let numberOctet = parseInt(octet);
                        if (numberOctet < 0 || numberOctet > 255) {
                            return false;
                        }
                    }
                    return true;
                }
                let ips = [];
                for (let i = 1; i < input.length; i++) {
                    for (let j = i + 1; j < input.length; j++) {
                        for (let k = j + 1; k < input.length; k++) {
                            let subArrays = [];
                            subArrays.push(input.slice(0, i));
                            subArrays.push(input.slice(i, j));
                            subArrays.push(input.slice(j, k));
                            subArrays.push(input.slice(k));
                            let ip = subArrays.join(".");
                            if (isIP(ip)) {
                                ips.push(ip);
                            }
                        }
                    }
                }
                return ips;
            },

            /**
             * @param {number[][]} matrix
             * @returns {number} 
             */
            "Minimum Path Sum in a Triangle": function (matrix) {
                let rows = matrix.length;
                function findSum(posX, posY, path) {
                    let _path = [...path].concat(matrix[posX][posY]);
                    if (posX === rows - 1) {
                        return _path.reduce((acc, x) => acc + x, 0);
                    } else {
                        let sumLeft = findSum(posX + 1, posY, _path);
                        let sumRight = findSum(posX + 1, posY + 1, _path);
                        if (sumLeft < sumRight) {
                            return sumLeft;
                        }
                        return sumRight;
                    }
                }
                let sum = findSum(0, 0, []);
                return sum;
            },

            /**
             * @param {string} input
             * @returns {string[]}
             */
            "Sanitize Parentheses in Expression": function (input) {
                function checkString(tmpInput) {
                    let total = 0;
                    for (let ch of tmpInput) {
                        if (ch === "(") {
                            total += 1;
                        }
                        else if (ch === ")") {
                            total -= 1;
                        }
                        if (total < 0) {
                            break;
                        }
                    }
                    return total === 0;
                }
                let solutions = new Set();
                let queue = [input];
                let newQueue = [];
                while (queue.length > 0) {
                    let _input = queue[0];
                    queue.splice(0, 1);
                    if (checkString(_input)) {
                        solutions.add(_input);
                    } else {
                        for (let i = 0; i < _input.length; i++) {
                            if (![")", "("].includes(_input[i])) {
                                continue;
                            }
                            let substr = Array.from(_input);
                            substr.splice(i, 1);
                            substr = substr.join("");
                            if (checkString(substr)) {
                                solutions.add(substr);
                            }
                            if (substr.length > 2) {
                                if (!newQueue.includes(substr)) {
                                    newQueue.push(substr);
                                }
                            }
                        }
                    }
                    if (queue.length === 0 && solutions.size === 0) {
                        queue = newQueue;
                        newQueue = [];
                    }
                }
                if (solutions.size === 0) {
                    solutions.add("");
                }
                return Array.from(solutions);
            },

            /**
             * @param {number[][]} matrix
             * @returns {string} 
             */
            "Shortest Path in a Grid": function (matrix) {
                let shortestPath = [];
                let shortestPathSize = Number.POSITIVE_INFINITY;
                let rows = matrix.length;
                let columns = matrix[0].length;

                /**
                 * @param {number} posX
                 * @param {number} posY
                 * @param {string[]} path 
                 * @param {number[]} visited 
                 */
                function findShortest(posX, posY, path, visited) {
                    /**
                     * @param {number} nextPosX 
                     * @param {number} nextPosY 
                     * @param {string} dir 
                     */
                    function nextNode(nextPosX, nextPosY, dir) {
                        // Check if obstacle
                        if (matrix[nextPosX][nextPosY] !== 1) {
                            let i = ((nextPosX) * columns) + (nextPosY);
                            // Check if not already visited
                            if (!visited.includes(i)) {
                                let _path = findShortest(nextPosX, nextPosY, path.concat([dir]), visited.concat([i]));
                                if (_path && _path.length < shortestPathSize) {
                                    shortestPathSize = _path.length;
                                    shortestPath = _path;
                                }
                            }
                        }
                    }

                    // End
                    if (posX === rows - 1 && posY === columns - 1) {
                        return path;
                    } else {
                        if (path.length + 1 < shortestPathSize) {
                            // Down
                            if (posX + 1 < rows)
                                nextNode(posX + 1, posY, "D");

                            // Right
                            if (posY + 1 < columns)
                                nextNode(posX, posY + 1, "R");

                            // Left
                            if (posY - 1 >= 0)
                                nextNode(posX, posY - 1, "L");

                            // Up
                            if (posX - 1 >= 0)
                                nextNode(posX - 1, posY, "U");
                        }
                    }
                }
                findShortest(0, 0, [], [0]);
                return shortestPath.join("");
            },

            /**
            * @param {number[][]} matrix
            * @return {number[]}
            */
            "Spiralize Matrix": function (matrix) {
                let rows = matrix.length;
                let columns = matrix[0].length;
                let directions = {
                    right: {
                        bound: columns,
                        mov: [0, 1]
                    },
                    down: {
                        bound: rows,
                        mov: [1, 0]
                    },
                    left: {
                        bound: -1,
                        mov: [0, -1]
                    },
                    up: {
                        bound: 0,
                        mov: [-1, 0]
                    }
                };
                let dirIndex = 0;
                let pos = [0, 0];
                let canMove = true;
                let spiral = [matrix[pos[0]][pos[1]]];
                let dirNames = Object.keys(directions);
                while (canMove) {
                    // Get direction params based on index
                    let direction = directions[dirNames[dirIndex % dirNames.length]];
                    for (let i = 0; i < pos.length; i++) {
                        if (direction.mov[i] !== 0) {
                            // Move
                            let tmp = pos[i] + direction.mov[i];
                            // Checks if outside bound
                            if (tmp === direction.bound) {
                                // Update new bound
                                direction.bound -= direction.mov[i];
                                // Changes direction
                                dirIndex += 1;
                            } else {
                                pos[i] = tmp;
                                // Save number
                                spiral.push(matrix[pos[0]][pos[1]]);
                            }
                        }
                    }
                    // If all numbers saved, stops
                    if (spiral.length === columns * rows) {
                        canMove = false;
                    }
                }
                return spiral;
            },

            /**
             * @param {number[][]} array 
             * @returns {number}
             */
            "Subarray with Maximum Sum": function (array) {
                let maxSum = 0;
                for (let i = 0; i < array.length; i++) {
                    let sum = array[i];
                    for (let j = i; j < array.length; j++) {
                        if (i !== j)
                            sum += array[j];
                        if (sum > maxSum) {
                            maxSum = sum;
                        }
                    }
                }
                return maxSum;
            },

            /**
             * @param {number} int
             * @returns {number} 
             */
            "Total Ways to Sum": function (int) {
                let results = {}
                function partitions(remainder, min) {
                    let key = `${remainder}-${min}`;
                    if (key in results) return results[key];
                    let total = 0;
                    if (remainder === min) {
                        return 1;
                    }
                    else {
                        for (let i = min; i <= remainder; i++) {
                            total += partitions(remainder - min, i);
                        }
                    }
                    results[key] = total;
                    return total;
                }
                let total = 0;
                for (let i = 1; i < int; i++) {
                    total += partitions(int, i);
                }
                return total;
            },

            /**
             * @param {number} int
             * @returns {number} 
             */
            "Total Ways to Sum II": function (input) {
                let results = {}
                let int = input[0];
                let set = input[1];
                function partitions(remainder, minIndex) {
                    let key = `${remainder}-${minIndex}`;
                    if (key in results) return results[key];
                    let total = 0;
                    if (remainder === set[minIndex]) {
                        return 1;
                    }
                    else {
                        for (let i = minIndex; i < set.length; i++) {
                            if (remainder - set[i] < 0) {
                                break;
                            }
                            total += partitions(remainder - set[minIndex], i);
                        }
                    }
                    results[key] = total;
                    return total;
                }
                let total = 0;
                for (let i = 0; i < set.length; i++) {
                    total += partitions(int, i);
                }
                return total;
            },

            /**
             * @param {number[][]} matrix
             * @returns {number}
             */
            "Unique Paths in a Grid II": function (matrix) {
                /**
                 * @param {number} posX
                 * @param {number} posY  
                 * @param {number[][]} matrix 
                 */
                function findEnd(posX, posY, matrix) {
                    let totalPaths = 0;
                    let rows = matrix.length;
                    let columns = matrix[0].length;
                    // End
                    if (posX === rows - 1 && posY === columns - 1) {
                        return 1;
                    } else {
                        // Down
                        if (posX + 1 < rows) {
                            if (matrix[posX + 1][posY] !== 1) {
                                totalPaths += findEnd(posX + 1, posY, matrix);
                            }
                        }
                        // Right
                        if (posY + 1 < columns) {
                            if (matrix[posX][posY + 1] !== 1) {
                                totalPaths += findEnd(posX, posY + 1, matrix);
                            }
                        }
                    }
                    return totalPaths;
                }
                let totalPaths = findEnd(0, 0, matrix);
                return totalPaths;
            }
        }
    }

    /**
     * 
     * @param {string} type
     * @param {string} file
     * @param {string} server   
     * @param {*} data 
     */
    solve(type, file, server, data) {
        let dummyTries = 50;
        let dummySuccess = 0;
        if (type in this.solutions) {
            console.log(`Resolving ${type} - ${file}`);
            // Test solver 10 times before solve contract
            for (let i = 0; i < dummyTries; i++) {
                let dummyFilename = this.ns.codingcontract.createDummyContract(type);
                let dummyContract = this.ns.codingcontract.getContract(dummyFilename);
                let dummySolution = this.solutions[type](dummyContract.data);
                try {
                    let dummyReward = this.ns.codingcontract.attempt(dummySolution, dummyFilename);
                    this.ns.rm(dummyFilename);
                    if (dummyReward) {
                        dummySuccess += 1;
                    } else {
                        this.ns.tprint(UI.styleText(`${type}: Incorrect solution for dummy contract ${i + 1}/${dummyTries}\nInput: ${dummyContract.data}`, { "bold": true, "color": "red" }));
                        break;
                    }
                }
                catch (e) {
                    this.ns.tprint(UI.styleText(`${type}: Incorrect solution for dummy contract ${i + 1}/${dummyTries}\nInput: ${dummyContract.data}`, { "bold": true, "color": "red" }));
                    this.ns.rm(dummyFilename);
                    break;
                }
            }
            if (dummySuccess === dummyTries) {
                let solution = this.solutions[type](data);
                let reward = this.ns.codingcontract.attempt(solution, file, server);
                if (reward) {
                    this.ns.tprint(UI.styleText(`${type} solved!`, { "bold": true, "color": "green" }));
                    this.ns.tprint(reward);
                }
            }
        }
    }
}

/** @param {NS} ns */
export async function main(ns) {
    let utils = new Utils(ns);
    ns.tprint(`\n${UI.generateBanner(ns, "CONTRACTS")}`);
    utils.killOthers();

    let cmd = ns.flags(FLAGS);

    if (!cmd || (!cmd.view && !cmd.solve)) {
        ns.tprint(`Allowed option: ${FLAGS.map(x => `--${x[0]}`).join(", ")}`);
        ns.exit();
    }

    let network = new Network(ns);
    let servers = network.getServers();
    let contracts = [];
    for (let server of servers) {
        let files = ns.ls(server.name);
        for (let j = 0; j < files.length; j++) {
            let file = files[j];
            if (file.endsWith(".cct")) {
                if (server.name === "home") {
                    ns.rm(file, "home");
                    continue;
                }
                let contract = ns.codingcontract.getContract(file, server.name);
                contracts.push({
                    file: file,
                    server: server.name,
                    meta: contract
                });
            }
        }
    }
    if (cmd.view) {
        contracts.sort((a, b) => a.meta.type.localeCompare(b.meta.type))
        let contractsView = "\n";
        for (let contract of contracts) {
            if (!cmd.type || (cmd.type && contract.meta.type === cmd.type)) {
                contractsView += UI.styleText(`${"=".repeat(50)}\n`, { color: "cyan", bold: true });
                contractsView += UI.styleText(`Server: ${contract.server}\n`, { bold: true });
                contractsView += UI.styleText(`File name: ${contract.file}\n`, { bold: true });
                contractsView += UI.styleText(`Type: ${contract.meta.type}\n`, { bold: true });
                contractsView += UI.styleText(`${"=".repeat(50)}\n\n`, { color: "cyan", bold: true });
                contractsView += UI.styleText(`${contract.meta.description}\n\n`, { color: "yellow", bold: true });
            }
        }
        ns.tprint(contractsView);
    }
    if (cmd.solve) {
        let contractSolver = new ContractSolver(ns);
        for (let contract of contracts) {
            contractSolver.solve(contract.meta.type, contract.file, contract.server, contract.meta.data);
        }
    }
}

export function autocomplete(data, args) {
    let contracts = Object.values(data.enums.CodingContractName).map(x => `"${x}"`);
    if (args[args.length - 1] == "--type" || (args[args.length - 2] == "--type" && !contracts.includes(args[args.length - 1]))) {
        return contracts;
    }
    return FLAGS.map(x => `--${x[0]}`);
}