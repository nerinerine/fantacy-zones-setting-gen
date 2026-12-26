export const TOTAL_UNITS = 10000;
export const STEP = 0.05;
export const PRECISION = 4;
export const STEP_UNITS = Math.round(STEP * TOTAL_UNITS);
export const MIN_CELL_UNITS = 1;

interface Rect {
    x: number;
    y: number;
    w: number;
    h: number;
}

interface Zone {
    hitRect: Rect;
}

export function allocateUnits(count: number): number[] {
    const base = Math.floor(TOTAL_UNITS / count);
    const remainder = TOTAL_UNITS % count;
    return Array.from(
        { length: count },
        (_, index) => base + (index < remainder ? 1 : 0),
    );
}

export function evenEdges(count: number): number[] {
    const edges = [0];
    let position = 0;
    for (const units of allocateUnits(count)) {
        position += units;
        edges.push(position);
    }
    return edges;
}

export function toFraction(units: number): number {
    return units / TOTAL_UNITS;
}

export function clampEdgeUnits(
    edges: readonly number[],
    index: number,
    requestedUnits: number,
): number {
    const min = edges[index - 1] + MIN_CELL_UNITS;
    const max = edges[index + 1] - MIN_CELL_UNITS;
    return Math.min(Math.max(requestedUnits, min), max);
}

export function edgeFromValue(
    edges: readonly number[],
    index: number,
    value: number,
): number {
    if (!Number.isFinite(value)) {
        return edges[index];
    }
    const requested = Math.round(value * TOTAL_UNITS);
    return clampEdgeUnits(edges, index, requested);
}

export function dragEdgeUnits(
    edges: readonly number[],
    index: number,
    startUnits: number,
    pointerDeltaUnits: number,
): number {
    const stepCount = Math.round(Math.abs(pointerDeltaUnits) / STEP_UNITS);
    const steps = pointerDeltaUnits < 0 ? -stepCount : stepCount;
    return clampEdgeUnits(edges, index, startUnits + steps * STEP_UNITS);
}

export function buildZones(
    rowEdges: readonly number[],
    colEdges: readonly number[],
): Zone[] {
    const zones: Zone[] = [];

    for (let row = 0; row < rowEdges.length - 1; ++row) {
        for (let col = 0; col < colEdges.length - 1; ++col) {
            const x = colEdges[col];
            const y = rowEdges[row];
            zones.push({
                hitRect: {
                    x: toFraction(x),
                    y: toFraction(y),
                    w: toFraction(colEdges[col + 1] - x),
                    h: toFraction(rowEdges[row + 1] - y),
                },
            });
        }
    }

    return zones;
}
