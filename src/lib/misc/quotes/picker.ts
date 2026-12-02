export function chooseRandomQuoteIndex(
  quoteCount: number,
  randomValue = Math.random(),
): number | null {
  if (!Number.isInteger(quoteCount) || quoteCount < 0) {
    throw new RangeError("Quote count must be a non-negative integer.");
  }
  if (!Number.isFinite(randomValue) || randomValue < 0 || randomValue >= 1) {
    throw new RangeError("Random value must be greater than or equal to 0 and less than 1.");
  }
  if (quoteCount === 0) return null;
  return Math.floor(randomValue * quoteCount);
}
