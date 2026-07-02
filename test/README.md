# End-to-end tests

Drives the real app in headless system Chrome (`/usr/bin/google-chrome` via
`playwright-core`) against a live Anthropic API — this costs a few cents per
run and needs credits on the Console account.

## Prerequisites

- `hidden/apikeys.env` containing `CLAUDE=sk-ant-...` (git-ignored)
- Dev server running: `pnpm dev --port 5199` (or set `BASE_URL`)

## Run

```sh
pnpm test:pdf   # regenerate test/output/test-form.pdf (sample application form)
pnpm test:e2e   # full journey: settings → upload → extraction → answers → review → publish
```

The drive script walks the whole user flow: enters the API key on the
Settings page, uploads the generated form, waits for vision extraction,
answers every question through the one-at-a-time UI, screenshots the PDF
review overlay, and downloads the published PDF.

All artifacts land in `test/output/` (git-ignored):
`shots/*.png` step screenshots, `test-form.pdf` the blank form,
`filled.pdf` the published result.
