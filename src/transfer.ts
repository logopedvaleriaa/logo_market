import type { State } from "./model";

// Keep unselected profiles and all of their dependent rows on this device.
export function transferData(source: State, selected: Set<string>): State {
  const owned = (row: { student: string }) => selected.has(row.student);
  const inventory = source.inventory.filter(owned);
  const items = new Set(inventory.map((row) => row.id));
  const included = (row: { id: string }) => items.has(row.id);
  return {
    version: source.version,
    revision: source.revision,
    settings: source.settings,
    products: source.products,
    categories: source.categories,
    events: source.events,
    albums: source.albums,
    medals: source.medals,
    students: source.students.filter((row) => selected.has(row.id)),
    wallets: source.wallets.filter(owned),
    wishes: source.wishes.filter(owned),
    stickers: source.stickers.filter(owned),
    purchases: source.purchases.filter(owned),
    operations: source.operations.filter(owned),
    awards: source.awards.filter(owned),
    diary: source.diary.filter(owned),
    inventory,
    pets: source.pets.filter(included),
    furniture: source.furniture.filter(included),
    room: source.room.filter(included),
  };
}
