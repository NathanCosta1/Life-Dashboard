export type TowelAnimalBlock = { text: string };
export type TowelAnimal = {
  id: string;
  date: string | null;
  caption: string;
  imageObjectId: string | null;
};

export function parseTowelAnimals(blocks: TowelAnimalBlock[]): TowelAnimal[] {
  let currentTowel: TowelAnimal | null = null;
  const towelAnimals: TowelAnimal[] = [];

  for (const block of blocks) {
    const text = block.text.trim();
    const imageMatch = text.match(/\[IMG:([^\]]+)\]/);
    const captionText = text.replace(/\[IMG:[^\]]+\]/g, "").trim();
    const match = captionText.match(/^(\d{1,2}\/\d{1,2}\/\d{4})\s*:\s*(.+)$/);

    if (match) {
      currentTowel = {
        id: `towel-${towelAnimals.length}`,
        date: match[1],
        caption: match[2],
        imageObjectId: imageMatch?.[1] ?? null,
      };
      towelAnimals.push(currentTowel);
    } else if (imageMatch && currentTowel) {
      currentTowel.imageObjectId = imageMatch[1];
    }
  }

  return towelAnimals;
}
