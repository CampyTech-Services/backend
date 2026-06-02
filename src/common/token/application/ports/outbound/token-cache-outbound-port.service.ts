/**
 * Outbound port for caching token-like values.
 *
 * Implementations should provide a simple key/value cache with TTL semantics
 * (e.g., Redis). This port is used to store short-lived tokens or codes that
 * need quick retrieval and expiration behavior.
 */
export abstract class TokenCacheOutboundPortService {
  /**
   * Retrieve a cached string value by `key`, or `null` if not present.
   */
  abstract get(key: string): Promise<string | null>;

  /**
   * Store `value` under `key` with a TTL in seconds.
   */
  abstract set(key: string, value: string, ttlSeconds: number): Promise<void>;
}
