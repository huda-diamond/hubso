# Hubso

Warns a Hargeisa notary, before signing, if the same plot (by its TR or File No) was already sold through another office.
All data is fictional. The app speaks English; the test contracts are in Somali. The full plan (sections 0–13) and the build notes are in `CLAUDE.md`.

## Setup

`.env.local` (never committed, never shared):

```
ANTHROPIC_API_KEY=sk-ant-...
ANTHROPIC_MODEL=claude-haiku-5-5
```

If the model cannot read the PDF file, add `PDF_MODE=text` (plan B: the model gets the PDF text).

## The demo

1. `npm run reset-data`, then `npm run dev`, then open http://localhost:3000
2. Choose **Office B**, type a notary name, upload `test-data/pdfs/01-clean-FileNo310.pdf`, click **Check contract**.
   The chain connects. Click **Approve**. The approval appears in the audit log.
3. Click **New check**. Upload `test-data/pdfs/02-cali-TR245.pdf`.
   Red warning: "WARNING: proof needed". Cali says he inherited TR 245, but Office A's record shows another buyer.
   Read the message to Office A (no names, no prices) and click **Send**. Then click **Reject**. The audit log shows both decisions.

## Tests

| Command | What it checks | AI? |
|---|---|---|
| `npm test` | File numbers, chain check, proof-needed, privacy, contract checks, the agent loop with a fake model | No |
| `npm run eval -- --code-only` | The 8 test contracts, through the code checks only | No |
| `npm run eval` | The 8 test contracts, read by the real model | Yes (a few cents) |
| `npm run demo-check` | The whole demo through the running app (start `npm run dev` first) | Yes (a few cents) |
