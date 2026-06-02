-- Keep provider webhook and verification events as an append-only audit trail.
CREATE TABLE "payment_transaction_event" (
    "id" UUID NOT NULL,
    "provider" "PaymentProvider" NOT NULL DEFAULT 'SQUAD',
    "reference" TEXT,
    "eventType" TEXT NOT NULL,
    "status" "PaymentStatus",
    "payload" JSON,
    "headers" JSON,
    "transactionId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_transaction_event_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "payment_transaction_event_reference_idx" ON "payment_transaction_event"("reference");
CREATE INDEX "payment_transaction_event_eventType_idx" ON "payment_transaction_event"("eventType");
CREATE INDEX "payment_transaction_event_status_idx" ON "payment_transaction_event"("status");
CREATE INDEX "payment_transaction_event_transactionId_idx" ON "payment_transaction_event"("transactionId");

ALTER TABLE "payment_transaction_event"
ADD CONSTRAINT "payment_transaction_event_transactionId_fkey"
FOREIGN KEY ("transactionId") REFERENCES "payment_transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;
