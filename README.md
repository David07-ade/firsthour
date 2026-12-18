# FirstHour

**First aid when money goes wrong in Nigeria.**

Live: https://firsthour-ng.vercel.app (no sign-up, works on a phone or a computer)

A buyer shows a shop attendant a "credit alert" and walks off with the goods. The alert was fake. Someone types one digit wrong and ₦85,000 lands in a stranger's account. A seller on Instagram takes a deposit and blocks you. In each case, what you do in the first hour decides whether the money comes back, and most people don't know what to do.

**Your first line of defence when money goes wrong.** One place to verify payments, respond to scams, recover from mistakes and protect your business.

FirstHour has five tools:

- **Get paid safely.** Before a buyer transfers, the seller sends a payment link with a unique reference (like FH-7K2QP). The buyer pays and shares the receipt, FirstHour checks it, and the seller confirms from their own account. Both screens show Waiting, Pending, Confirmed or Not received, live.
- **Is this alert real?** Paste the SMS or add a screenshot. FirstHour looks for the signs of a fake, then sends the owner a one-tap link: the attendant's screen changes to "It's in my account" or "Not there" before anything is released.
- **Is this account safe to pay?** Before paying a seller you don't know, check their account number against scams other FirstHour users reported. It shows how many people and how recently, never names.
- **I sent money to the wrong account.** What to tell your bank in the first hour, the complaint letter written for you, and a live countdown to every deadline, up to the CBN if your bank goes quiet.
- **I've been scammed.** Tell it what happened in your own words, in English or Pidgin. You get what to do in the next 15 minutes, the evidence to save, and the letters for your bank and the police.

## How the alert check works

The verdict comes from plain rules in [`lib/alert.ts`](lib/alert.ts), not from AI, so the same alert always gets the same answer and nobody can talk their way past it. It checks:

| Check | Why it matters |
| --- | --- |
| The balance maths | A fake alert app makes up the balance. Old balance + amount must equal the new balance |
| Who sent it | Banks send alerts from their name, not from an 080 number |
| Pending, processing, "will reflect" | That money hasn't landed |
| A "transfer successful" receipt | It's the buyer's own screen. It proves nothing about your account |
| Links, or requests to call, reply, refund or share an OTP | A credit alert never asks you to do anything |
| Debit instead of credit, wrong account digits, wrong amount, words that don't match figures | Signs the alert isn't about this payment |
| A date in the future, or an old alert | Typed, or reused |
| Pushy wording and odd number formats | Real alerts look the same every time |

It never says an alert is real. A text can always be faked: only the account can prove money arrived. So the best it can say is "no red flags", and the owner always confirms.

Each problem is underlined in the alert, numbered, and explained in plain words.

## Case tracking

Every recovery case has a timeline (incident reported, bank contacted, complaint submitted, reference number recorded, follow-up due, resolved), a place to record the bank's tracking number and the complaint date (which then fill the CBN letter), deadline reminders for your calendar, and a case report to save as PDF or print. My cases shows everything in one dashboard, and a case can be marked resolved or deleted.

## The account warning list

When someone opens a scam case, they can tick **Warn others**. The account number the money went to joins an anonymous list, and the next person who checks that number, or types it into a form, sees the warning.

It's built so one person can't smear an account: reports come only from scam cases (never wrong transfers, which aren't the recipient's fault), each person can report an account once, there's a daily cap per person and per network (the network address is hashed, never stored), and anyone can withdraw their report. Deleting the case removes it. Account 2088887766 carries three sample reports, labelled as samples on screen, so the warning can be seen in the demo.

## Where AI is used

Google Gemini (`gemini-3.5-flash-lite`, free tier) does three jobs, in [`lib/gemini.ts`](lib/gemini.ts):

1. **Reading a screenshot.** It copies the alert text and notes visual oddities. The rules then judge that text.
2. **Explaining the result** in English, Pidgin, Yorùbá, Hausa or Igbo, with a polite line the attendant can say to the buyer, and **reading it aloud** with Gemini's voice model (`gemini-3.8-flash-lite-tts`). For Yorùbá, Hausa and Igbo it tries the larger `gemini-flash-latest` first, because the wording is better, and falls back to the fast model if it's busy.
3. **Turning a scam story into a form.** You check and edit every field before anything is saved.

If the AI is slow or out of quota, the app says so and the person carries on: pasting text instead of a screenshot, or filling the form by hand. The checks themselves never wait for it.

## Where the recovery steps come from

Every step in a recovery plan names its source, and the [Proof page](https://firsthour-ng.vercel.app/proof#sources) quotes them:

- The CBN's guide **How to lodge a complaint**: complain to your bank first, allow 2 weeks; escalate to the CBN's Consumer Protection Department (cpd@cbn.gov.ng) if the bank doesn't acknowledge you or give a tracking number within 3 days, or doesn't resolve it.
- The CBN's **2018 regulation on instant transfers**, as explained by the law firm 1st Attorneys: for a customer's mistake, the receiving bank can hold the money for up to 2 weeks while it seeks the recipient's consent, then the banks' auditors mediate; otherwise a court order is needed.
- The CBN's 2015 circular requiring banks to have **fraud desks**.

This is guidance, not legal advice.

## What's real and what's a sample

| Real | Sample or limited |
| --- | --- |
| The rules engine, every verdict and highlighted phrase | The sample alerts are made up |
| Screenshot reading and explanations by Gemini | FirstHour can't see bank accounts, so the owner always confirms |
| The owner's link and the live answer | Letters are drafts for you to send |
| Recovery plans, letters, deadlines and calendar files | Guidance, not legal advice |

## Privacy

No sign-up. Checks and cases belong to a private cookie in your browser; nobody else can open them. Screenshots are read and thrown away; only the text read from them is kept. The owner's link shows the amount and the note, nothing else.

## Run it

You need Node 22 or newer, a Postgres database and a Gemini API key.

```bash
npm install
# .env.local: DATABASE_URL=postgres://…  GEMINI_API_KEY=…
npm run dev     # http://localhost:4330
npm test        # 34 tests: every sample alert, the parser, junk input, the recovery plans
```

The tables are created on first use ([`lib/db.ts`](lib/db.ts)).

## How we tested it

- `npm test`: 34 unit tests, including 24 sample alerts with the verdict a careful person should reach.
- `node test/flow.mjs`: every flow in a real browser, on a computer and on a phone screen. It catches a fake, has the owner answer from a second device, reads a screenshot, makes both recovery plans, checks the letters and the calendar file, and confirms one visitor can't open another's checks.
- `node test/stress.mjs`: 60 checks at once, oversized and malformed uploads, script injection, 30 simultaneous owner taps, simultaneous ticks on a case, and 80 page loads at once.
- `node test/features.mjs`: the account list (demo warning, live lookup while typing, report, another person sees it, withdraw, flood limit) and the five languages with real voice audio, on both screen sizes.
- `node test/pay.mjs`: a payment request between a seller and a buyer on two devices (both ways round), a stranger trying to confirm it, the case timeline, the reference number flowing into the CBN letter, the case report, and the dashboard.
- `node test/look.mjs`: screenshots of every page on both screen sizes, failing on sideways scrolling.

## Built with

Next.js 15, React 19, TypeScript, PostgreSQL on Supabase, hosted on Vercel. Google Gemini for screenshot reading, explanations and the scam helper. The Archivo typeface. Claude Code helped write the code.

Built from scratch for Zura Hack: Beta Edition, starting 18 December 2026.
