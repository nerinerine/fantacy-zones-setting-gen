<script setup lang="ts">
import { ref, watch, type Ref } from "vue"
import { NConfigProvider, darkTheme } from 'naive-ui'
import { NInputNumber, NFlex, NButton } from "naive-ui"

import exporter from "./components/exporter";
import {
  PRECISION,
  STEP,
  TOTAL_UNITS,
  allocateUnits,
  clampUnits,
  remainingUnits,
  toFraction,
} from "./zones";

const PREVIEW_SIZE = 60;

const row = ref(1); // 行数
const col = ref(1); // 列数

const rowUnits: Ref<number[]> = ref(allocateUnits(1)); // 行高
const colUnits: Ref<number[]> = ref(allocateUnits(1)); // 列宽

watch(row, (nRow: number) => {
  rowUnits.value = allocateUnits(nRow);
});
watch(col, (nCol: number) => {
  colUnits.value = allocateUnits(nCol);
});

function setRowUnits(index: number, value: number | null) {
  if (value === null) return;
  rowUnits.value[index] = clampUnits(rowUnits.value, index, value);
}

function setColUnits(index: number, value: number | null) {
  if (value === null) return;
  colUnits.value[index] = clampUnits(colUnits.value, index, value);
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

    <div class="preview">
      <n-flex v-for="h, hIndex in rowUnits" :size="[0, 0]" align="stretch">
        <n-flex v-for="w, wIndex in colUnits" align="stretch" :size="[0, 0]"
          :style="{ height: toFraction(h) * PREVIEW_SIZE + 'vh' }" vertical>
          <div class="zone" :style="{ width: toFraction(w) * PREVIEW_SIZE + 'vw' }">

            <div>{{ hIndex }},{{ wIndex }}</div>
            <n-input-number :min="0" :max="toFraction(remainingUnits(colUnits, wIndex))"
              :step="STEP" :precision="PRECISION" :value="toFraction(w)"
              @update:value="setColUnits(wIndex, $event)" />
            <n-input-number :min="0" :max="toFraction(remainingUnits(rowUnits, hIndex))"
              :step="STEP" :precision="PRECISION" :value="toFraction(h)"
              @update:value="setRowUnits(hIndex, $event)" />

          </div>
        </n-flex>
      </n-flex>
    </div>

    <div style=" text-align: center;">
      <n-button strong secondary @click="() => exporter(rowUnits, colUnits)"> 导出 </n-button>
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
  width: v-bind(PREVIEW_SIZE + "vw");
  height: v-bind(PREVIEW_SIZE + "vh");
  background-color: #28292f;
  margin: 3vh auto;
}

.zone {
  box-sizing: border-box;
  border: 1px solid #3b5f7d;
  height: 100%;
  color: #ccc;
  text-align: center;

  >* {
    margin: 2em;
  }

  >.n-input-number {
    text-align: left;
  }

}
</style>