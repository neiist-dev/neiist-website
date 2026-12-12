import { metrics } from "@opentelemetry/api";

/**
 * Custom business meters for the `neiist.` namespace.
 *
 * Counters are cheap to create and are safe to import from the Node.js
 * runtime (including `proxy.ts`, which always runs on Node.js in Next 16).
 * Heartbeat state lives on `globalThis` so the Next.js server bundle and the
 * proxy bundle share a single source of truth and only one of them registers
 * the observable gauge callbacks.
 */
interface MeterState {
  gaugesRegistered: boolean;
  lastWorkerPump: number;
  lastRetentionRun: number;
}

const globalForMeters = globalThis as unknown as {
  __neiistMeters?: MeterState;
};

function getMeterState(): MeterState {
  if (!globalForMeters.__neiistMeters) {
    globalForMeters.__neiistMeters = {
      gaugesRegistered: false,
      lastWorkerPump: 0,
      lastRetentionRun: 0,
    };
  }
  return globalForMeters.__neiistMeters;
}

const meter = metrics.getMeter("neiist-custom-metrics");

export const ratelimitCounter = meter.createCounter("neiist.ratelimit.decisions", {
  description: "Total rate limit evaluations by route and outcome",
});

export const botCounter = meter.createCounter("neiist.bots.blocked", {
  description: "Rejected bot requests by matched User-Agent name",
});

export const ordersCounter = meter.createCounter("neiist.orders", {
  description: "Shop order lifecycle events by payment method and status",
});

export const autoCancelCounter = meter.createCounter("neiist.orders.autocancelled", {
  description: "Orders auto-cancelled by the Redis expire job",
});

export const paymentOutcomesCounter = meter.createCounter("neiist.payments.outcomes", {
  description: "Payment outcomes by provider (mbway, sumup, sumup_bridge, cash)",
});

export const workerJobsCounter = meter.createCounter("neiist.redis.worker.jobs", {
  description: "Redis stream worker jobs by type and outcome (ack, retry, dlq)",
});

export const stockHoldsCounter = meter.createCounter("neiist.redis.holds", {
  description: "Redis stock hold lifecycle (acquired, released, conflict, expired)",
});

function registerGauges(): void {
  const state = getMeterState();
  if (state.gaugesRegistered) return;
  state.gaugesRegistered = true;

  meter
    .createObservableGauge("neiist.worker.last_pump", {
      description: "Unix timestamp of last Redis delayed-job pump execution",
    })
    .addCallback((result) => {
      if (state.lastWorkerPump > 0) result.observe(state.lastWorkerPump);
    });

  meter
    .createObservableGauge("neiist.retention.last_success", {
      description: "Unix timestamp of last monthly GDPR PII retention cleanup",
    })
    .addCallback((result) => {
      if (state.lastRetentionRun > 0) result.observe(state.lastRetentionRun);
    });
}

registerGauges();

export function recordWorkerPumpHeartbeat(): void {
  getMeterState().lastWorkerPump = Date.now();
}

export function recordRetentionHeartbeat(): void {
  getMeterState().lastRetentionRun = Date.now();
}
