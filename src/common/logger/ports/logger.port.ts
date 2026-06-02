import { LogLevel } from '@/common/logger/types';

/**
 * Abstract logger port used across the application to emit structured logs.
 *
 * Concrete adapters implement this port to integrate logging libraries
 * (e.g., Winston, Pino) while keeping the application code decoupled from
 * any specific logger implementation.
 */
export abstract class LoggerPortService {
  /**
   * Set the logging context for subsequent log entries (e.g., request id, service name).
   */
  abstract setContext(context: string): void;

  /**
   * Create a child logger bound to a narrower context.
   */
  abstract createChildLogger(context: string): LoggerPortService;

  /**
   * Log an error-level message. `trace` may be an Error or stack trace.
   */
  abstract error(message: string, trace?: string | Error, context?: string): void;

  /**
   * Log a warning-level message with optional structured `data`.
   */
  abstract warn(message: string, context?: string, data?: Record<string, unknown>): void;

  /**
   * Generic log entry for unspecified level.
   */
  abstract log(message: string, context?: string, data?: Record<string, unknown>): void;

  /**
   * Log an informational message.
   */
  abstract info(message: string, context?: string, data?: Record<string, unknown>): void;

  /**
   * Log a debug-level message for development and troubleshooting.
   */
  abstract debug(message: string, context?: string, data?: Record<string, unknown>): void;

  /**
   * Log a verbose message with detailed context.
   */
  abstract verbose(message: string, context?: string, data?: Record<string, unknown>): void;

  /**
   * Log a message including a correlation id to trace distributed requests.
   */
  abstract logWithCorrelation(level: LogLevel, message: string, correlationId: string, context?: string, data?: Record<string, unknown>): void;
}
