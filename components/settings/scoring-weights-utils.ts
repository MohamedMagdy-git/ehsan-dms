export interface WeightBound {
  value: number;
  min: number;
  max: number;
  fallbackDefault: number;
}

export function rebalanceWeightsTo100(items: WeightBound[]): number[] {
  const count = items.length;
  const result = items.map((item) =>
    Math.min(item.max, Math.max(item.min, Math.round(item.value)))
  );
  const locked = new Array<boolean>(count).fill(false);
  let remainingTarget = 100;

  for (let pass = 0; pass < count; pass++) {
    let unlockedSum = 0;
    let unlockedCount = 0;
    for (let i = 0; i < count; i++) {
      if (!locked[i]) {
        unlockedSum += result[i];
        unlockedCount++;
      }
    }
    if (unlockedCount === 0) break;

    let anyLockedThisPass = false;
    const rawValues = new Array<number>(count).fill(0);
    const unlockedDefaultSum = items.reduce(
      (acc, it, idx) => (locked[idx] ? acc : acc + it.fallbackDefault),
      0
    );

    for (let i = 0; i < count; i++) {
      if (locked[i]) continue;
      const ratio =
        unlockedSum > 0
          ? result[i] / unlockedSum
          : items[i].fallbackDefault / Math.max(1, unlockedDefaultSum);
      const scaled = ratio * remainingTarget;

      rawValues[i] = scaled;
      if (scaled <= items[i].min) {
        result[i] = items[i].min;
        locked[i] = true;
        remainingTarget -= items[i].min;
        anyLockedThisPass = true;
      } else if (scaled >= items[i].max) {
        result[i] = items[i].max;
        locked[i] = true;
        remainingTarget -= items[i].max;
        anyLockedThisPass = true;
      }
    }

    if (!anyLockedThisPass) {
      for (let i = 0; i < count; i++) {
        if (!locked[i]) {
          result[i] = Math.floor(rawValues[i]);
        }
      }
      let diff = 100 - result.reduce((a, b) => a + b, 0);
      const remainders = items
        .map((_, idx) => ({
          idx,
          frac: locked[idx] ? -1 : rawValues[idx] - result[idx],
        }))
        .sort((a, b) => b.frac - a.frac);

      while (diff > 0) {
        const candidate = remainders.find((r) => result[r.idx] < items[r.idx].max);
        if (!candidate) break;
        result[candidate.idx] += 1;
        diff--;
      }
      while (diff < 0) {
        const candidate = [...remainders]
          .reverse()
          .find((r) => result[r.idx] > items[r.idx].min);
        if (!candidate) break;
        result[candidate.idx] -= 1;
        diff++;
      }
      break;
    }
  }

  return result;
}
