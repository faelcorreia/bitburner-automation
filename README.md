# Bitburner automation

## Overview

Bitburner is a programming game. Players can write scripts in JavaScript to automate tasks, hack servers, and grow their wealth.

The idea here is registry all the knowledge gathered while playing this.

A lot still needed to implement.

## Scripts

The following scripts are located in the repository root. Short descriptions explain their purpose and typical usage.

- `augmentations.js`: Lists augmentations available from factions, showing ownership status and stat multipliers. Supports specifying different stats (e.g., `--stat hacking`) to filter and sort augmentations by their impact on that stat.
- `autocrack.js`: Automatically finds and cracks servers across the network using the hacking utilities. Supports a `--loop` flag to run continuously with a configurable delay.
- `files.js`: Lists files on all servers that are not `.exe` or `.js`.
- `hwgw.js`: Implements the distributed Hack/Weaken/Grow (HW/GW) batching strategy. Calculates timings and threads, schedules batches across available servers, and synchronizes phase completion through a port.
- `infiltration.js`: Prints information about infiltration locations, with reward values sorted by reputation.
- `investor.js`: Automated stock trading bot leveraging 4S Market Data. Uses a forecast-based momentum strategy (buy > 0.6, sell < 0.5) to manage a portfolio using 50% of player funds. Includes brokerage fee optimization and automatic liquidation on exit.
- `paths.js`: Lists the path to all servers and can copy a sequence of `connect` commands for a specified server to the clipboard (use `--server` to choose the target).
- `servers.js`: Prints a table of server information (root access, hackable, running hacking threads, money/security percentages, RAM, weaken time). Can run in a loop for live updates.
- `spender.js`: Automated spending manager that allocates a percentage of player money to server upgrades and Hacknet purchases. Supports `--loop` to run periodically and `--keep` to reserve funds for buying programs.

### Usage

```bash
run <script_name.js>
```

## Acknowledgments

- Thanks to the Bitburner community. What an amazing game.
