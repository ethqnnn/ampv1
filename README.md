# Amplify — PR Campaign Tool

A working proof-of-concept tool for managing PR campaigns from brief to outreach. Single user, runs locally in your browser, all data stored in localStorage.

## How to run

1. Open the `amplify` folder in VS Code
2. Right-click `index.html` → **Open with Live Server**
3. Browser opens at `http://127.0.0.1:5500`
4. Click "Create your first campaign" to begin

## Setting up AI (optional but recommended)

1. Sign up at [console.x.ai](https://console.x.ai) — you get **$25 free credits** on signup
2. Generate an API key from the dashboard
3. In Amplify, click the ⚙ gear icon (top right)
4. Paste your key, click "Test connection", then "Save"
5. AI features (pitch generation, media releases, fact sheets, invites, outreach emails) are now active

Each AI generation costs approximately $0.005-0.02. Your $25 credits will last for hundreds of generations.

**Without AI:** The tool still works — you can manage campaigns, add influencers, screen them with trust scores, and track outreach. AI features show a "Configure AI" message until you add a key.

## How to use

### 1. Campaign Brief
Fill in your campaign details — brand, name, objective, target audience, period, region, platforms, success markers. Select launch formats (multiple allowed). Upload brand assets (logo, photos, videos — max 2MB each). Click "Save brief & generate influencer shortlist".

### 2. Influencer Discovery
Browse Instagram/TikTok/YouTube manually to find creators. When you find one:
- Click "+ Add Influencer" 
- Paste their handle and platform — click "Open ↗" to view their profile in a new tab
- Type in their metrics (follower count, avg likes, avg comments)
- Estimate audience country breakdown (Singapore %, regional %, other %)
- Estimate 24h follower spike % (check Social Blade) and bot comment %
- Watch the live trust score update as you fill in numbers
- Click "Save influencer"

The trust score uses 4 rules:
- ≥50% audience in target country
- ≥2% engagement rate
- ≤20% follower spike in 24h
- ≤10% bot comments

When you've added all influencers, click "Select" on the ones you want for the campaign, then "Confirm selection".

### 3. Press Pitch List
Click "✨ Generate pitches with AI" to get 4-6 publication-worthy pitch ideas with target Singapore publications.

### 4. Documents
Click "✨ Generate documents with AI" to auto-generate:
- Media release per pitch (up to 3)
- Product fact sheet
- Media invite
- Bespoke invite (for VIPs)

Click any document to open the editor. You can edit, regenerate, copy to clipboard, or download as .txt.

### 5. Outreach
For each selected influencer:
- Click "Compose" to open the outreach modal
- Switch between Email / DM / Follow-up
- Click "✨ Generate with AI" to get a personalized message
- Click "Open in Email" to launch your default email client with the message pre-filled
- Or click "Copy" + "Open profile" for DMs (paste into Instagram/TikTok manually)
- Click "Mark as sent" to track status

The outreach panel shows live stats: Contacted / Replied / No reply / Declined.

## Tech stack

- Plain HTML + CSS + vanilla JavaScript (no frameworks)
- Tailwind-style CSS (custom, no build step)
- localStorage for persistence
- Grok API (xAI) for AI features
- mailto: links for email outreach

## Known limitations (it's a POC)

- All data stored in browser localStorage (~5MB total). Don't upload huge files.
- File uploads stored as base64 in localStorage (2MB limit per file)
- Single user, no auth, no backend
- Manual influencer discovery (no scraping APIs — that requires paid services)
- Email/DM messages are generated but you send them yourself (mailto: opens your email client)
- Designed for 1-3 active campaigns at a time

## File structure

```
amplify/
├── index.html      # Main UI
├── styles.css      # All styling
├── data.js         # localStorage layer + screening logic
├── ai.js           # Grok API client + all AI prompts
├── app.js          # Main app logic, all UI handlers
└── README.md       # This file
```

## Backup your data

Your campaigns are stored in browser localStorage. To back up:
1. Open browser DevTools (F12) → Application → Local Storage
2. Find `amplify_campaigns` key
3. Copy the value (JSON) and save it somewhere safe

To restore: paste the value back into the same key.

## Reset everything

Settings → "Reset everything" — permanently deletes all data.
