<script setup lang="ts">
import { computed, ref, watch, type Ref } from "vue"
import { NConfigProvider, darkTheme } from 'naive-ui'
import { NInputNumber, NFlex, NButton } from "naive-ui"

import exporter from "./components/exporter";
import {
  MIN_CELL_UNITS,
  PRECISION,
  STEP,
  TOTAL_UNITS,
  dragEdgeUnits,
  edgeFromValue,
  evenEdges,
  toFraction,
} from "./zones";

const PREVIEW_SIZE = 60;

const row = ref(1); // 行数
const col = ref(1); // 列数

const rowEdges: Ref<number[]> = ref(evenEdges(1));
const colEdges: Ref<number[]> = ref(evenEdges(1));

const preview = ref<HTMLElement | null>(null);

type Axis = "row" | "col";

interface DragState {
  axis: Axis;
  index: number;
  pointerId: number;
  startUnits: number;
  startPointerUnits: number;
}

const drag = ref<DragState | null>(null);

watch(row, (nRow: number) => {
  rowEdges.value = evenEdges(nRow);
  drag.value = null;
});
watch(col, (nCol: number) => {
  colEdges.value = evenEdges(nCol);
  drag.value = null;
});

const cells = computed(() => {
  const result = [];
  for (let rowIndex = 0; rowIndex < rowEdges.value.length - 1; ++rowIndex) {
    for (let colIndex = 0; colIndex < colEdges.value.length - 1; ++colIndex) {
      const left = colEdges.value[colIndex];
      const top = rowEdges.value[rowIndex];
      result.push({
        row: rowIndex,
        col: colIndex,
        style: {
          left: toFraction(left) * 100 + "%",
          top: toFraction(top) * 100 + "%",
          width: toFraction(colEdges.value[colIndex + 1] - left) * 100 + "%",
          height: toFraction(rowEdges.value[rowIndex + 1] - top) * 100 + "%",
        },
      });
    }
  }
  return result;
});

function edgeMinFraction(edges: readonly number[], index: number) {
  return toFraction(edges[index - 1] + MIN_CELL_UNITS);
}

function edgeMaxFraction(edges: readonly number[], index: number) {
  return toFraction(edges[index + 1] - MIN_CELL_UNITS);
}

function setRowEdge(index: number, value: number | null) {
  if (value === null) return;
  rowEdges.value[index] = edgeFromValue(rowEdges.value, index, value);
}

function setColEdge(index: number, value: number | null) {
  if (value === null) return;
  colEdges.value[index] = edgeFromValue(colEdges.value, index, value);
}

function pointerUnits(axis: Axis, event: PointerEvent): number | null {
  const rect = preview.value?.getBoundingClientRect();
  if (!rect) return null;
  const size = axis === "col" ? rect.width : rect.height;
  if (size <= 0) return null;
  const offset = axis === "col"
    ? event.clientX - rect.left
    : event.clientY - rect.top;
  return offset / size * TOTAL_UNITS;
}

function startDrag(axis: Axis, index: number, event: PointerEvent) {
  if (event.button !== 0) return;
  const pointer = pointerUnits(axis, event);
  if (pointer === null) return;
  if (!(event.currentTarget instanceof HTMLElement)) return;

  const edges = axis === "col" ? colEdges.value : rowEdges.value;
  event.preventDefault();
  event.currentTarget.setPointerCapture(event.pointerId);
  drag.value = {
    axis,
    index,
    pointerId: event.pointerId,
    startUnits: edges[index],
    startPointerUnits: pointer,
  };
}

function moveDrag(event: PointerEvent) {
  const state = drag.value;
  if (!state || state.pointerId !== event.pointerId) return;
  const pointer = pointerUnits(state.axis, event);
  if (pointer === null) return;

  const edges = state.axis === "col" ? colEdges.value : rowEdges.value;
  edges[state.index] = dragEdgeUnits(
    edges,
    state.index,
    state.startUnits,
    pointer - state.startPointerUnits,
  );
}

function endDrag(event: PointerEvent) {
  const state = drag.value;
  if (!state || state.pointerId !== event.pointerId) return;
  if (event.currentTarget instanceof HTMLElement
    && event.currentTarget.hasPointerCapture(event.pointerId)) {
    event.currentTarget.releasePointerCapture(event.pointerId);
  }
  drag.value = null;
}

function isDragging(axis: Axis, index: number) {
  return drag.value?.axis === axis && drag.value.index === index;
}
</script>

<template>
  <n-config-provider :theme="darkTheme">

    <h1 style="text-align: center;">生成配置</h1>

    <div id="counters">

      <n-flex align="center" justify="space-between" class="ipt">
        <span>行：</span>
        <n-input-number :min="1" :max="TOTAL_UNITS" :precision="0" v-model:value="row" />
      </n-flex>

      <n-flex align="center" justify="space-between" class="ipt">
        <span>列：</span>
        <n-input-number :min="1" :max="TOTAL_UNITS" :precision="0" v-model:value="col" />
      </n-flex>

    </div>

    <div class="preview" ref="preview">
      <div v-for="cell in cells" :key="`${cell.row}-${cell.col}`" class="zone" :style="cell.style">
        <div>{{ cell.row }},{{ cell.col }}</div>
      </div>

      <div
        v-for="(position, offset) in colEdges.slice(1, -1)"
        :key="`col-${offset}`"
        class="divider vertical"
        :class="{ dragging: isDragging('col', offset + 1) }"
        :style="{ left: toFraction(position) * 100 + '%' }"
        @pointerdown="startDrag('col', offset + 1, $event)"
        @pointermove="moveDrag"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @lostpointercapture="endDrag"
      ></div>

      <div
        v-for="(position, offset) in rowEdges.slice(1, -1)"
        :key="`row-${offset}`"
        class="divider horizontal"
        :class="{ dragging: isDragging('row', offset + 1) }"
        :style="{ top: toFraction(position) * 100 + '%' }"
        @pointerdown="startDrag('row', offset + 1, $event)"
        @pointermove="moveDrag"
        @pointerup="endDrag"
        @pointercancel="endDrag"
        @lostpointercapture="endDrag"
      ></div>

      <label
        v-for="(position, offset) in colEdges.slice(1, -1)"
        :key="`col-input-${offset}`"
        class="edge-field vertical-field"
        :style="{ left: toFraction(position) * 100 + '%' }"
      >
        <n-input-number
          :min="edgeMinFraction(colEdges, offset + 1)"
          :max="edgeMaxFraction(colEdges, offset + 1)"
          :step="STEP"
          :precision="PRECISION"
          :show-button="false"
          :value="toFraction(position)"
          @update:value="setColEdge(offset + 1, $event)"
        />
      </label>

      <label
        v-for="(position, offset) in rowEdges.slice(1, -1)"
        :key="`row-input-${offset}`"
        class="edge-field horizontal-field"
        :style="{ top: toFraction(position) * 100 + '%' }"
      >
        <n-input-number
          :min="edgeMinFraction(rowEdges, offset + 1)"
          :max="edgeMaxFraction(rowEdges, offset + 1)"
          :step="STEP"
          :precision="PRECISION"
          :show-button="false"
          :value="toFraction(position)"
          @update:value="setRowEdge(offset + 1, $event)"
        />
      </label>
    </div>

    <div style=" text-align: center;">
      <n-button strong secondary @click="() => exporter(rowEdges, colEdges)"> 导出 </n-button>
    </div>

  </n-config-provider>
</template>

<style scoped>
.ipt {
  width: 15vw;
  margin: 3vh auto;

  .n-input-number {
    width: 10vw;
  }
}

.preview {
  position: relative;
  width: v-bind(PREVIEW_SIZE + "vw");
  height: v-bind(PREVIEW_SIZE + "vh");
  background-color: #28292f;
  margin: 3vh auto calc(3vh + 52px);
}

.zone {
  position: absolute;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #3b5f7d;
  color: #ccc;
  pointer-events: none;
  overflow: hidden;
}

.divider {
  position: absolute;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  touch-action: none;
  user-select: none;
}

.divider::before {
  content: "";
  background: #63e2b7;
  border-radius: 999px;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.3);
}

.divider.vertical {
  top: 0;
  bottom: 0;
  width: 16px;
  margin-left: -8px;
  cursor: col-resize;
}

.divider.vertical::before {
  width: 3px;
  height: 100%;
}

.divider.horizontal {
  left: 0;
  right: 0;
  height: 16px;
  margin-top: -8px;
  cursor: row-resize;
}

.divider.horizontal::before {
  width: 100%;
  height: 3px;
}

.divider:hover::before {
  background: #7fe7c4;
}

.divider.dragging {
  z-index: 3;
}

.divider.dragging::before {
  background: #f0a020;
}

.edge-field {
  position: absolute;
  z-index: 4;
  display: flex;
  align-items: center;
  color: #ccc;
  font-size: 0.85rem;
  white-space: nowrap;
}

.edge-field:hover,
.edge-field:focus-within {
  z-index: 5;
}

.vertical-field {
  top: calc(100% + 10px);
  transform: translateX(-50%);
}

.horizontal-field {
  right: calc(100% + 12px);
  transform: translateY(-50%);
}

.edge-field .n-input-number {
  width: 96px;
}
</style>
