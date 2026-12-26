import { saveAs } from "file-saver";

import { buildZones } from "../zones";

export default function (rowUnits: number[], colUnits: number[]) {
    const result: string = JSON.stringify(buildZones(rowUnits, colUnits));
    saveAs(new Blob([result], { type: "application/json" }), "setting.json");
}
