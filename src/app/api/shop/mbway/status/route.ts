import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getOrderByNumber } from "@/lib/db/repositories/shop.repository";
import {
  checkMbWayStatus,
  getMbWayCachedRequest,
  handleMbWayStatusUpdate,
} from "@/lib/payments/ifthenpay";
import { paymentBroadcaster } from "@/lib/payments/broadcaster";
import { getCheckoutSession } from "@/lib/redis/sessions";
import { canAccessCheckoutSession } from "@/lib/shop/checkout";
import { hasPermission } from "@/lib/security/permissions";
import { MBWAY_STATUS } from "@/types/shop/ifthenpay";
import type { PaymentEventPayload } from "@/types/shop/payment";

const TERMINAL_CACHED_STATUSES = new Set(["paid", "declined", "expired", "failed"]);
const TERMINAL_STATUS_CODES = new Set<string>([
  MBWAY_STATUS.PAID,
  MBWAY_STATUS.DECLINED,
  MBWAY_STATUS.EXPIRED,
  MBWAY_STATUS.FAILED,
  MBWAY_STATUS.INIT_ERROR,
]);

export async function GET(req: NextRequest) {
  const auth = await getAuthenticatedUser();
  if (!auth?.user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const requestId = searchParams.get("requestId");
  const orderNumber = searchParams.get("orderNumber");
  if (!requestId)
    return NextResponse.json({ error: "Missing requestId parameter" }, { status: 400 });

  if (!hasPermission(auth.user, "pos:access") && !hasPermission(auth.user, "orders:read")) {
    const cached = await getMbWayCachedRequest(requestId);
    const targetOrderNumbers = cached?.orderNumbers?.length
      ? cached.orderNumbers
      : [cached?.orderNumber || orderNumber].filter((n): n is string => Boolean(n));
    if (targetOrderNumbers.length === 0)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    for (const num of targetOrderNumbers) {
      const [session, order] = await Promise.all([getCheckoutSession(num), getOrderByNumber(num)]);
      const allowed = session
        ? canAccessCheckoutSession(session, auth.user)
        : order?.user_istid === auth.user.istid;
      if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  const encoder = new TextEncoder();
  // Reverse proxies timeout idle streams; cap single SSE connection to 90s.
  // Browser EventSource automatically reconnects on clean closure if still pending.
  const maxDurationMs = 90 * 1000;
  const startTime = Date.now();
  let cleanupRef: (() => void) | null = null;

  const stream = new ReadableStream({
    async start(controller) {
      let isClosed = false;
      let heartbeatTimer: ReturnType<typeof setInterval> | null = null;
      let wakeUpResolver: (() => void) | null = null;

      const safeClose = () => {
        if (!isClosed) {
          isClosed = true;
          if (heartbeatTimer) {
            clearInterval(heartbeatTimer);
            heartbeatTimer = null;
          }
          if (wakeUpResolver) {
            wakeUpResolver();
            wakeUpResolver = null;
          }
          unsubBroadcaster();
          try {
            controller.close();
          } catch {
            // Already closed or aborted
          }
        }
      };

      cleanupRef = safeClose;

      const sendEvent = (event: string, data: unknown) => {
        if (isClosed) return;
        try {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          safeClose();
        }
      };

      req.signal.addEventListener("abort", () => {
        safeClose();
      });

      // 15-second keep-alive comment so reverse proxies do not drop connection
      heartbeatTimer = setInterval(() => {
        if (isClosed) return;
        try {
          controller.enqueue(encoder.encode(": keep-alive\n\n"));
        } catch {
          safeClose();
        }
      }, 15000);

      const triggerWakeup = () => {
        if (wakeUpResolver) {
          wakeUpResolver();
          wakeUpResolver = null;
        }
      };

      // Subscribe to payment broadcaster for instant push wakeup
      const unsubReq = paymentBroadcaster.onPaymentUpdate(
        requestId,
        (_payload: PaymentEventPayload) => {
          triggerWakeup();
        }
      );
      const unsubOrder = orderNumber
        ? paymentBroadcaster.onPaymentUpdate(orderNumber, (_payload: PaymentEventPayload) => {
            triggerWakeup();
          })
        : () => {};

      const unsubBroadcaster = () => {
        unsubReq();
        unsubOrder();
      };

      // Send initial connect tick
      sendEvent("connected", { requestId, orderNumber });

      const checkPayment = async (): Promise<boolean> => {
        const cached = await getMbWayCachedRequest(requestId);
        if (cached?.status && TERMINAL_CACHED_STATUSES.has(cached.status)) {
          sendEvent(cached.status, {
            type: "status",
            status: cached.status.toUpperCase(),
            orderNumber: cached.orderNumber || orderNumber,
            requestId,
            message: cached.message || "",
          });
          safeClose();
          return true;
        }

        const statusRes = await checkMbWayStatus(requestId);
        const statusCode = String(statusRes?.Status || "").trim();

        if (TERMINAL_STATUS_CODES.has(statusCode)) {
          const result = await handleMbWayStatusUpdate({
            requestId,
            statusCode,
            orderNumber,
            verifiedBy: "ifthenpay-poll",
            message: statusRes.Message,
          });
          sendEvent(result.status, {
            type: "status",
            status: result.status.toUpperCase(),
            orderNumber: result.orderNumber || orderNumber,
            requestId,
            message: result.message,
          });
          safeClose();
          return true;
        }

        // In-progress / Pending acceptance
        sendEvent("pending", {
          status: "PENDING",
          message: statusRes.Message || "A aguardar confirmação...",
          elapsed: Math.round((Date.now() - startTime) / 1000),
        });

        return false;
      };

      const waitForNext = (ms: number): Promise<void> => {
        return new Promise((resolve) => {
          let timer: ReturnType<typeof setTimeout> | null = null;
          const done = () => {
            if (timer) clearTimeout(timer);
            wakeUpResolver = null;
            resolve();
          };
          wakeUpResolver = done;
          timer = setTimeout(done, ms);
        });
      };

      while (!isClosed && Date.now() - startTime < maxDurationMs) {
        try {
          const terminal = await checkPayment();
          if (terminal) return;
        } catch {
          sendEvent("pending", {
            status: "PENDING",
            warning: "A verificar estado...",
          });
        }

        // Wait up to 5s for fallback check, or wake up instantly on push event
        await waitForNext(5000);
      }

      // Stream duration capped at 90s: cleanly close so browser EventSource seamlessly reconnects
      safeClose();
    },
    cancel() {
      if (cleanupRef) cleanupRef();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
