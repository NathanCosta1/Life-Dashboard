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

export function getQuoteWheelTargetRotation(
  index: number,
  quoteCount: number,
  currentRotation: number,
  fullTurns = 5,
): number {
  if (!Number.isInteger(quoteCount) || quoteCount <= 0) {
    throw new RangeError("Quote count must be a positive integer.");
  }
  if (!Number.isInteger(index) || index < 0 || index >= quoteCount) {
    throw new RangeError("Quote index must identify an entry in the wheel.");
  }
  if (!Number.isFinite(currentRotation)) {
    throw new RangeError("Current rotation must be a finite number.");
  }
  if (!Number.isInteger(fullTurns) || fullTurns <= 0) {
    throw new RangeError("Full turns must be a positive integer.");
  }

  const slice = 360 / quoteCount;
  const selectedCenter = (index + 0.5) * slice;
  const currentPosition = ((selectedCenter + currentRotation) % 360 + 360) % 360;
  const alignment = (360 - currentPosition) % 360;
  return currentRotation + fullTurns * 360 + alignment;
}
