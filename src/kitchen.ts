export type KitchenSlot = 'icing' | 'topping' | 'decoration';
export type Bake = 'cake' | 'cupcake';
export interface KitchenItem { id: string; name: string; slot: KitchenSlot; icon: string; needed: number }
export interface KitchenProgress {
  correct: number;
  attempts: number;
  tableCorrect: number[];
  designs: Record<Bake, Partial<Record<KitchenSlot, string>>>;
}

export const KITCHEN_ITEMS: KitchenItem[] = [
  { id: 'pink-icing', name: 'Roze glazuur', slot: 'icing', icon: '🌸', needed: 0 },
  { id: 'chocolate-icing', name: 'Chocoladeglazuur', slot: 'icing', icon: '🍫', needed: 2 },
  { id: 'mint-icing', name: 'Mintglazuur', slot: 'icing', icon: '🍃', needed: 4 },
  { id: 'sprinkles', name: 'Regenbooghagelslag', slot: 'topping', icon: '🌈', needed: 6 },
  { id: 'strawberry', name: 'Aardbeien', slot: 'topping', icon: '🍓', needed: 8 },
  { id: 'stars', name: 'Suikersterretjes', slot: 'topping', icon: '⭐', needed: 10 },
  { id: 'cherry', name: 'Kers', slot: 'decoration', icon: '🍒', needed: 12 },
  { id: 'heart', name: 'Suikerhartje', slot: 'decoration', icon: '💖', needed: 14 },
  { id: 'crown', name: 'Gouden kroontje', slot: 'decoration', icon: '👑', needed: 16 },
];

export function defaultKitchen(): KitchenProgress {
  return { correct: 0, attempts: 0, tableCorrect: Array(10).fill(0), designs: { cake: { icing: 'pink-icing' }, cupcake: { icing: 'pink-icing' } } };
}

function count(value: unknown): number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : 0;
}

export function readKitchen(value: unknown): KitchenProgress {
  const base = defaultKitchen();
  if (!value || typeof value !== 'object') return base;
  const data = value as Partial<KitchenProgress>;
  const correct = count(data.correct);
  const designs = { cake: { ...base.designs.cake }, cupcake: { ...base.designs.cupcake } };
  for (const bake of ['cake', 'cupcake'] as const) {
    const design = data.designs?.[bake];
    if (!design || typeof design !== 'object') continue;
    for (const item of KITCHEN_ITEMS) {
      if (item.needed <= correct && design[item.slot] === item.id) designs[bake][item.slot] = item.id;
    }
  }
  return {
    correct,
    attempts: Math.max(correct, count(data.attempts)),
    tableCorrect: Array.from({ length: 10 }, (_, index) => count(data.tableCorrect?.[index])),
    designs,
  };
}

export interface KitchenProblem { groups: number; perGroup: number }

export function createKitchenProblem(table: number, random: () => number = Math.random, previous?: KitchenProblem): KitchenProblem {
  const exclude = previous?.perGroup === table ? previous.groups : 0;
  const candidate = 1 + Math.floor(random() * (exclude ? 9 : 10));
  return { groups: exclude && candidate >= exclude ? candidate + 1 : candidate, perGroup: table };
}

export function kitchenJumpChoices(current: number, perGroup: number): number[] {
  const answer = current + perGroup;
  const choices = answer === 100 ? [98, 99, 100] : [answer, answer + 1, answer > 1 ? answer - 1 : answer + 2];
  return choices.sort((a, b) => a - b);
}

export function recordKitchenAttempt(kitchen: KitchenProgress, table: number, correct: boolean): KitchenProgress {
  const tableCorrect = [...kitchen.tableCorrect];
  if (correct) tableCorrect[table - 1] += 1;
  return { ...kitchen, attempts: kitchen.attempts + 1, correct: kitchen.correct + Number(correct), tableCorrect };
}

export function decorate(kitchen: KitchenProgress, bake: Bake, id: string): KitchenProgress {
  const item = KITCHEN_ITEMS.find((candidate) => candidate.id === id);
  if (!item || item.needed > kitchen.correct) return kitchen;
  return { ...kitchen, designs: { ...kitchen.designs, [bake]: { ...kitchen.designs[bake], [item.slot]: id } } };
}
