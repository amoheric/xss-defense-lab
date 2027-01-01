const catalog = [
  { id: "P01", name: "Notebook", category: "Stationery" },
  { id: "P02", name: "Pencil", category: "Stationery" },
  { id: "P03", name: "Desk Lamp", category: "Workspace" },
  { id: "P04", name: "Sketchbook", category: "Stationery" },
] as const;
export function findCatalog(query: string) {
  return catalog.filter(item => item.name.toLowerCase().includes(query.toLowerCase()));
}
