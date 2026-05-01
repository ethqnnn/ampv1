// ============================================================
// AMPLIFY — AI Module (Grok API via xAI)
// ============================================================

const AI = {
  baseUrl: 'https://api.x.ai/v1',
  model: 'grok-3-fast',

  getKey() {
    return localStorage.getItem(Store.KEYS.aiKey) || '';
  },

  setKey(key) {
    if (key) localStorage.setItem(Store.KEYS.aiKey, key);
    else localStorage.removeItem(Store.KEYS.aiKey);
  },

  isConfigured() {
    return Boolean(this.getKey());
  },

  async call(systemPrompt, userPrompt, expectJson = false) {
    const key = this.getKey();
    if (!key) {
      return { error: 'AI not configured. Add your Grok key in Settings.' };
    }

    try {
      const res = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt }
          ],
          temperature: expectJson ? 0.3 : 0.7,
          max_tokens: 2000
        })
      });

      if (!res.ok) {
        const errText = await res.text();
        return { error: `API error ${res.status}. ${errText.substring(0, 200)}` };
      }

      const data = await res.json();
      const content = data.choices?.[0]?.message?.content;
      if (!content) return { error: 'Empty AI response.' };

      if (expectJson) {
        try {
          const cleaned = content
            .replace(/```json\s*/g, '')
            .replace(/```\s*/g, '')
            .trim();
          return { content: JSON.parse(cleaned) };
        } catch (e) {
          return { error: 'AI returned malformed JSON. Try regenerating.' };
        }
      }

      return { content };
    } catch (err) {
      return { error: `Network error: ${err.message}` };
    }
  },

  async test() {
    const result = await this.call(
      'You are a helpful assistant.',
      'Reply with exactly: "Connected"',
      false
    );
    return result;
  },

  // ── PITCH GENERATION ─────────────────────────────────────
  async generatePitches(campaign) {
    const sys = `You are a senior PR strategist working in Singapore. Generate compelling press pitch ideas for a campaign brief. Each pitch should have a publication-worthy angle, suggested target publications, and a niche category.

Use real Singapore publications where relevant: CNA Lifestyle, The Straits Times Life, Harper's Bazaar Singapore, Her World, Vogue Singapore, Women's Weekly, Shape Singapore, Tatler Asia, Buro 24/7, Honeycombers, Time Out Singapore, The Business Times, Forbes Asia, Esquire Singapore, Female, Nylon Singapore, ELLE Singapore.

Return ONLY valid JSON in this exact format:
{
  "pitches": [
    {
      "headline": "Compelling pitch headline (max 12 words)",
      "publications": ["Publication 1", "Publication 2", "Publication 3"],
      "niche": "Beauty" | "Lifestyle" | "Fashion" | "Business" | "Wellness" | "F&B" | "Tech" | "Travel"
    }
  ]
}

Generate 4-6 pitches with varied angles (newsworthy, trend, business, lifestyle, behind-the-scenes).`;

    const user = `Campaign Brief:
- Brand: ${campaign.brand}
- Campaign: ${campaign.name}
- Objective: ${campaign.brief.objective}
- Target audience: ${campaign.brief.demographic}
- Region: ${campaign.brief.region}
- Period: ${campaign.brief.period}
- Platforms: ${campaign.brief.platforms}
- Success markers: ${campaign.brief.successMarkers}
- Launch formats: ${(campaign.brief.launchFormats || []).join(', ')}

Generate publication-worthy press pitch ideas for this campaign.`;

    return await this.call(sys, user, true);
  },

  // ── MEDIA RELEASE ────────────────────────────────────────
  async generateMediaRelease(campaign, pitch) {
    const sys = `You are a senior PR copywriter in Singapore. Write a complete, professional media release in standard press release format. Include:
- HEADLINE (compelling, all caps optional for the main line)
- DATELINE (e.g. "SINGAPORE, [Month Year]")
- LEAD PARAGRAPH (the news, who/what/when/where/why in 2-3 sentences)
- 3-4 BODY PARAGRAPHS (development of the story, quote from spokesperson if applicable, supporting details)
- BOILERPLATE (about the brand)
- CONTACT (placeholder: "For media enquiries, please contact...")

Tone: editorial, polished, factual but engaging. Singapore market context. ~400 words.

Return as plain text — NOT JSON. Use clear paragraph breaks.`;

    const user = `Brand: ${campaign.brand}
Campaign: ${campaign.name}
Pitch angle: ${pitch.headline}
Target niche: ${pitch.niche}
Campaign objective: ${campaign.brief.objective}
Period: ${campaign.brief.period}
Region: ${campaign.brief.region}
Target audience: ${campaign.brief.demographic}

Write a media release based on this pitch angle.`;

    return await this.call(sys, user, false);
  },

  // ── FACT SHEET ───────────────────────────────────────────
  async generateFactSheet(campaign) {
    const sys = `You write structured product/service fact sheets for PR use. Create a clear, scannable fact sheet with these sections:
- PRODUCT/SERVICE OVERVIEW
- KEY FEATURES & BENEFITS
- TARGET AUDIENCE
- AVAILABILITY & PRICING (mark as "TBC" if not specified)
- BRAND BACKGROUND

Use clear section headers. Plain text format. ~300 words.`;

    const user = `Brand: ${campaign.brand}
Campaign / Product: ${campaign.name}
Objective: ${campaign.brief.objective}
Target audience: ${campaign.brief.demographic}
Region: ${campaign.brief.region}
Success markers: ${campaign.brief.successMarkers}

Create the fact sheet.`;

    return await this.call(sys, user, false);
  },

  // ── MEDIA INVITE ─────────────────────────────────────────
  async generateMediaInvite(campaign) {
    const sys = `You write formal media invitations for PR launches in Singapore. The invite is for journalists and press attendees. Structure:
- SUBJECT LINE
- OPENING (formal greeting + intro)
- EVENT DETAILS (campaign, brand, date, time, location, dress code if relevant)
- WHY YOU'RE INVITED (the story angle)
- WHAT TO EXPECT (program highlights)
- RSVP (placeholder contact)

Tone: professional, dignified, journalist-respecting. ~250 words.

Return as plain text with clear sections.`;

    const user = `Brand: ${campaign.brand}
Campaign: ${campaign.name}
Period: ${campaign.brief.period}
Region: ${campaign.brief.region}
Launch formats: ${(campaign.brief.launchFormats || []).join(', ')}
Objective: ${campaign.brief.objective}

Write the media invite.`;

    return await this.call(sys, user, false);
  },

  // ── BESPOKE INVITE ───────────────────────────────────────
  async generateBespokeInvite(campaign) {
    const sys = `You write warm, exclusive bespoke invitations for VIP influencers and select media. More personal than a media invite — feels like a personal note. Structure:
- SUBJECT LINE (warm, intriguing)
- PERSONAL OPENING
- THE INVITATION (what makes this experience exclusive)
- WHAT TO EXPECT
- RSVP (warm, simple)

Tone: warm, conversational, exclusive but not pretentious. ~200 words.`;

    const user = `Brand: ${campaign.brand}
Campaign: ${campaign.name}
Period: ${campaign.brief.period}
Launch formats: ${(campaign.brief.launchFormats || []).join(', ')}
Target audience: ${campaign.brief.demographic}

Write the bespoke invite.`;

    return await this.call(sys, user, false);
  },

  // ── OUTREACH EMAIL ───────────────────────────────────────
  async generateOutreachEmail(campaign, influencer) {
    const sys = `You are a Singapore PR professional writing a personalized outreach email to an influencer. Tone: professional, warm, never pushy. Reference the influencer's specific niche and content.

Structure:
- Compelling subject (6-10 words)
- Greeting using their name
- Opening referencing their content/niche specifically (1-2 sentences)
- Campaign intro (2-3 sentences)
- The ask (1-2 sentences)
- Soft close (offer to share more)
- Sign-off with [Your Name] placeholder

Total: 130-170 words.

Return ONLY valid JSON:
{
  "subject": "string",
  "body": "string with \\n\\n between paragraphs"
}`;

    const user = `Influencer:
- Name: ${influencer.name}
- Handle: ${influencer.handle}
- Platform: ${influencer.platform}
- Followers: ${influencer.followers}
- Niches: ${(influencer.niches || []).join(', ')}

Campaign:
- Brand: ${campaign.brand}
- Campaign: ${campaign.name}
- Objective: ${campaign.brief.objective}
- Period: ${campaign.brief.period}
- Launch formats: ${(campaign.brief.launchFormats || []).join(', ')}
- Target audience: ${campaign.brief.demographic}

Write the outreach email.`;

    return await this.call(sys, user, true);
  },

  // ── DM VERSION ───────────────────────────────────────────
  async generateDM(campaign, influencer) {
    const sys = `You write brief, warm DMs to influencers for collaboration outreach. Casual but professional. Mobile-friendly.

Structure: greeting + brief mention of their content + campaign teaser + soft ask. 40-70 words. No subject line.

Return ONLY the message text. No JSON, no labels.`;

    const user = `Influencer: ${influencer.name} (${influencer.handle}) — ${influencer.platform}, niches: ${(influencer.niches || []).join(', ')}

Campaign: ${campaign.brand} — ${campaign.name}. ${campaign.brief.objective}

Write the DM.`;

    return await this.call(sys, user, false);
  },

  // ── FOLLOW-UP ────────────────────────────────────────────
  async generateFollowUp(campaign, influencer) {
    const sys = `You write polite follow-up emails to influencers who haven't replied. Acknowledge they're busy, briefly re-mention the opportunity, soft CTA. ~80-110 words.

Return ONLY valid JSON:
{
  "subject": "string (Re: original subject preferred)",
  "body": "string"
}`;

    const user = `Influencer: ${influencer.name} (${influencer.handle})
Campaign: ${campaign.brand} — ${campaign.name}
Period: ${campaign.brief.period}

Write the follow-up.`;

    return await this.call(sys, user, true);
  }
};
