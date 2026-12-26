export const TOTAL_UNITS = 10000;
export const STEP = 0.05;
export const PRECISION = 4;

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

export function toFraction(units: number): number {
    return units / TOTAL_UNITS;
}

export function remainingUnits(units: readonly number[], index: number): number {
    const used = units.reduce(
        (sum, value, current) => current === index ? sum : sum + value,
        0,
    );
    return TOTAL_UNITS - used;
}

export function clampUnits(
    units: readonly number[],
    index: number,
    value: number,
): number {
    if (!Number.isFinite(value)) {
        return units[index];
    }
    const requested = Math.round(value * TOTAL_UNITS);
    return Math.min(Math.max(requested, 0), remainingUnits(units, index));
}

export function buildZones(
    rowUnits: readonly number[],
    colUnits: readonly number[],
): Zone[] {
    const zones: Zone[] = [];
    let y = 0;

    rowUnits.forEach((h) => {
        let x = 0;
        colUnits.forEach((w) => {
            zones.push({
                hitRect: {
                    x: toFraction(x),
                    y: toFraction(y),
                    w: toFraction(w),
                    h: toFraction(h),
                },
            });
            x += w;
        });
        y += h;
    });

    return zones;
}
