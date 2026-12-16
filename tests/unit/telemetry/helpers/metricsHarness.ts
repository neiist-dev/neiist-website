import { metrics } from "@opentelemetry/api";
import {
  AggregationTemporality,
  DataPointType,
  MeterProvider,
  MetricReader,
} from "@opentelemetry/sdk-metrics";

export interface CollectedPoint {
  name: string;
  description: string;
  value: number;
  attributes: Record<string, unknown>;
}

export interface MetricsHarness {
  reader: CollectingMetricReader;
  provider: MeterProvider;
}

/**
 * A MetricReader that can be collected on demand by tests. The SDK v3
 * removed `InMemoryMetricReader`, so we expose `collect()` through the base
 * class instead.
 */
export class CollectingMetricReader extends MetricReader {
  constructor() {
    super({
      aggregationTemporalitySelector: () => AggregationTemporality.CUMULATIVE,
    });
  }

  protected onForceFlush(): Promise<void> {
    return Promise.resolve();
  }

  protected onShutdown(): Promise<void> {
    return Promise.resolve();
  }
}

/**
 * Installs a global meter provider for the current test file and clears the
 * `globalThis` heartbeat store so gauge registration is re-done against the
 * fresh provider. Must be called before importing any module that imports
 * `@/lib/telemetry/meters`.
 */
export function setupMetricsHarness(): MetricsHarness {
  metrics.disable();
  delete (globalThis as { __neiistMeters?: unknown }).__neiistMeters;

  const reader = new CollectingMetricReader();
  const provider = new MeterProvider({ readers: [reader] });
  metrics.setGlobalMeterProvider(provider);

  return { reader, provider };
}

export async function collectPoints(reader: CollectingMetricReader): Promise<CollectedPoint[]> {
  const { resourceMetrics } = await reader.collect();
  const points: CollectedPoint[] = [];

  for (const scope of resourceMetrics.scopeMetrics) {
    for (const metric of scope.metrics) {
      if (
        metric.dataPointType !== DataPointType.SUM &&
        metric.dataPointType !== DataPointType.GAUGE
      ) {
        continue;
      }
      for (const point of metric.dataPoints) {
        points.push({
          name: metric.descriptor.name,
          description: metric.descriptor.description ?? "",
          value: Number(point.value),
          attributes: { ...point.attributes },
        });
      }
    }
  }

  return points;
}

function attributesMatch(
  actual: Record<string, unknown>,
  expected: Record<string, unknown>
): boolean {
  return Object.entries(expected).every(([key, value]) => actual[key] === value);
}

/**
 * Sums every collected datapoint for `name` matching the given attributes.
 * Counters are cumulative, so tests should compare before/after values.
 */
export async function valueOf(
  reader: CollectingMetricReader,
  name: string,
  attributes: Record<string, unknown> = {}
): Promise<number> {
  const points = await collectPoints(reader);
  return points
    .filter((point) => point.name === name && attributesMatch(point.attributes, attributes))
    .reduce((total, point) => total + point.value, 0);
}

export async function pointNames(reader: CollectingMetricReader): Promise<string[]> {
  const points = await collectPoints(reader);
  return [...new Set(points.map((point) => point.name))].sort();
}
