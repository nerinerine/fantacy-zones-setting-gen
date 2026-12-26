import { saveAs } from "file-saver";

import { buildZones } from "../zones";

export default function (rowEdges: number[], colEdges: number[]) {
    const result: string = JSON.stringify(buildZones(rowEdges, colEdges));
    saveAs(new Blob([result], { type: "application/json" }), "setting.json");
}
