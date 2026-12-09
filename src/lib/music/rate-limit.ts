type RequestBucket = {
  count: number;
  resetAt: number;
};

const requestBuckets = new Map<string, RequestBucket>();
const requestWindowMs = 10 * 60 * 1000;
const requestLimit = 5;
const maximumTrackedClients = 2_048;

export function allowMusicRecommendationRequest(clientKey: string, now = Date.now()): boolean {
  for (const [key, bucket] of requestBuckets) {
    if (bucket.resetAt <= now) {
      requestBuckets.delete(key);
    }
  }

  const key = clientKey.trim().slice(0, 100) || "unknown";
  const bucket = requestBuckets.get(key);
  if (bucket?.resetAt && bucket.resetAt > now) {
    if (bucket.count >= requestLimit) {
      return false;
    }
    bucket.count += 1;
    return true;
  }

  if (requestBuckets.size >= maximumTrackedClients) {
    return false;
  }
  requestBuckets.set(key, { count: 1, resetAt: now + requestWindowMs });
  return true;
}
