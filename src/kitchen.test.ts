import { describe, expect, it } from 'vitest';
import { createKitchenProblem, decorate, defaultKitchen, kitchenJumpChoices, KITCHEN_ITEMS, readKitchen, recordKitchenAttempt } from './kitchen';
import { defaultProgress, loadProgress } from './game';

describe('kasteelkeuken', () => {
  it('oefent elke tafel met 1 tot en met 10 groepjes, tot 100', () => {
    for (let table = 1; table <= 10; table++) {
      expect(createKitchenProblem(table, () => 0)).toEqual({ groups: 1, perGroup: table });
      expect(createKitchenProblem(table, () => 0.999)).toEqual({ groups: 10, perGroup: table });
    }
    const largest = createKitchenProblem(10, () => 0.999);
    expect(largest.groups * largest.perGroup).toBe(100);
  });

  it('slaat de vorige opgave over zonder andere aantallen uit te sluiten', () => {
    for (let previous = 1; previous <= 10; previous++) {
      const results = Array.from({ length: 9 }, (_, index) => createKitchenProblem(4, () => (index + 0.1) / 9, { groups: previous, perGroup: 4 }).groups);
      expect(new Set(results).size).toBe(9);
      expect(results).not.toContain(previous);
      expect(results.every((value) => value >= 1 && value <= 10)).toBe(true);
    }
  });

  it('biedt voor elke sprong unieke keuzes met precies één juist antwoord', () => {
    for (let table = 1; table <= 10; table++) {
      for (let jump = 0; jump < 10; jump++) {
        const answer = (jump + 1) * table;
        const choices = kitchenJumpChoices(jump * table, table);
        expect(new Set(choices).size).toBe(3);
        expect(choices.filter((choice) => choice === answer)).toHaveLength(1);
        expect(choices.every((choice) => choice >= 0 && choice <= 100)).toBe(true);
      }
    }
  });

  it('verdient versieringen alleen met goede antwoorden en bewaart aparte ontwerpen', () => {
    let kitchen = recordKitchenAttempt(defaultKitchen(), 10, false);
    kitchen = recordKitchenAttempt(kitchen, 10, true);
    expect(kitchen.attempts).toBe(2);
    expect(kitchen.tableCorrect[9]).toBe(1);
    expect(decorate(kitchen, 'cake', 'chocolate-icing')).toEqual(kitchen);
    kitchen = recordKitchenAttempt(kitchen, 10, true);
    kitchen = decorate(kitchen, 'cake', 'chocolate-icing');
    expect(kitchen.designs.cake.icing).toBe('chocolate-icing');
    expect(kitchen.designs.cupcake.icing).toBe('pink-icing');
    expect(KITCHEN_ITEMS.filter((item) => item.needed <= kitchen.correct)).toHaveLength(2);
  });

  it('herstelt oudere voortgang en valideert opgeslagen versieringen', () => {
    const old = { ...defaultProgress(), xp: 10 };
    const { kitchen: _kitchen, ...withoutKitchen } = old;
    expect(loadProgress(JSON.stringify(withoutKitchen)).kitchen).toEqual(defaultKitchen());
    const kitchen = decorate(recordKitchenAttempt(recordKitchenAttempt(defaultKitchen(), 2, true), 2, true), 'cupcake', 'chocolate-icing');
    expect(loadProgress(JSON.stringify({ ...old, kitchen })).kitchen).toEqual(kitchen);
    expect(readKitchen({ correct: 0, designs: { cake: { icing: 'chocolate-icing' } } }).designs.cake.icing).toBe('pink-icing');
  });
});
