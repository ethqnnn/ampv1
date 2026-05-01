// ============================================================
// AMPLIFY — Data Layer
// localStorage persistence for campaigns
// ============================================================

const Store = {
  KEYS: {
    campaigns: 'amplify_campaigns',
    activeCampaign: 'amplify_active',
    aiKey: 'amplify_ai_key'
  },

  // ── Campaigns (collection) ─────────────────────────────────
  getCampaigns() {
    try { return JSON.parse(localStorage.getItem(this.KEYS.campaigns)) || []; }
    catch { return []; }
  },

  saveCampaigns(campaigns) {
    try {
      localStorage.setItem(this.KEYS.campaigns, JSON.stringify(campaigns));
      return true;
    } catch (e) {
      console.error('Storage failed:', e);
      Toast.error('Storage limit reached. Try removing assets or campaigns.');
      return false;
    }
  },

  getCampaign(id) {
    return this.getCampaigns().find(c => c.id === id) || null;
  },

  createCampaign(brand, name) {
    const campaign = {
      id: 'camp-' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
      brand: brand || 'Unnamed brand',
      name: name || 'Unnamed campaign',
      brief: {
        objective: '',
        demographic: '',
        period: '',
        region: 'Singapore',
        platforms: '',
        successMarkers: '',
        launchFormats: [],
        othersText: ''
      },
      briefSaved: false,
      assets: { logo: [], photos: [], videos: [] },
      influencers: [],
      pitches: [],
      documents: [],
      step: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const campaigns = this.getCampaigns();
    campaigns.push(campaign);
    this.saveCampaigns(campaigns);
    this.setActive(campaign.id);
    return campaign;
  },

  updateCampaign(id, updates) {
    const campaigns = this.getCampaigns();
    const idx = campaigns.findIndex(c => c.id === id);
    if (idx === -1) return null;
    campaigns[idx] = { ...campaigns[idx], ...updates, updatedAt: new Date().toISOString() };
    this.saveCampaigns(campaigns);
    return campaigns[idx];
  },

  deleteCampaign(id) {
    const campaigns = this.getCampaigns().filter(c => c.id !== id);
    this.saveCampaigns(campaigns);
    if (this.getActiveId() === id) {
      this.setActive(campaigns[0]?.id || null);
    }
  },

  // ── Active campaign ──────────────────────────────────────
  getActiveId() {
    return localStorage.getItem(this.KEYS.activeCampaign);
  },

  setActive(id) {
    if (id) localStorage.setItem(this.KEYS.activeCampaign, id);
    else localStorage.removeItem(this.KEYS.activeCampaign);
  },

  getActive() {
    const id = this.getActiveId();
    return id ? this.getCampaign(id) : null;
  },

  // ── Brief ────────────────────────────────────────────────
  saveBrief(campaignId, briefData) {
    const camp = this.getCampaign(campaignId);
    if (!camp) return null;
    camp.brief = { ...camp.brief, ...briefData };
    camp.briefSaved = true;
    if (camp.step < 2) camp.step = 2;
    return this.updateCampaign(campaignId, { brief: camp.brief, briefSaved: true, step: camp.step });
  },

  // ── Assets ───────────────────────────────────────────────
  saveAsset(campaignId, type, fileObj) {
    const camp = this.getCampaign(campaignId);
    if (!camp) return null;
    if (!camp.assets[type]) camp.assets[type] = [];
    camp.assets[type].push(fileObj);
    return this.updateCampaign(campaignId, { assets: camp.assets });
  },

  clearAssets(campaignId, type) {
    const camp = this.getCampaign(campaignId);
    if (!camp) return null;
    camp.assets[type] = [];
    return this.updateCampaign(campaignId, { assets: camp.assets });
  },

  // ── Influencers ──────────────────────────────────────────
  addInfluencer(campaignId, influencer) {
    const camp = this.getCampaign(campaignId);
    if (!camp) return null;
    influencer.id = 'inf-' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4);
    camp.influencers.push(influencer);
    return this.updateCampaign(campaignId, { influencers: camp.influencers });
  },

  updateInfluencer(campaignId, infId, updates) {
    const camp = this.getCampaign(campaignId);
    if (!camp) return null;
    const idx = camp.influencers.findIndex(i => i.id === infId);
    if (idx === -1) return null;
    camp.influencers[idx] = { ...camp.influencers[idx], ...updates };
    return this.updateCampaign(campaignId, { influencers: camp.influencers });
  },

  deleteInfluencer(campaignId, infId) {
    const camp = this.getCampaign(campaignId);
    if (!camp) return null;
    camp.influencers = camp.influencers.filter(i => i.id !== infId);
    return this.updateCampaign(campaignId, { influencers: camp.influencers });
  },

  // ── Pitches ──────────────────────────────────────────────
  setPitches(campaignId, pitches) {
    return this.updateCampaign(campaignId, { pitches });
  },

  updatePitch(campaignId, pitchId, updates) {
    const camp = this.getCampaign(campaignId);
    if (!camp) return null;
    const idx = camp.pitches.findIndex(p => p.id === pitchId);
    if (idx === -1) return null;
    camp.pitches[idx] = { ...camp.pitches[idx], ...updates };
    return this.updateCampaign(campaignId, { pitches: camp.pitches });
  },

  // ── Documents ────────────────────────────────────────────
  setDocuments(campaignId, documents) {
    return this.updateCampaign(campaignId, { documents });
  },

  updateDocument(campaignId, docId, updates) {
    const camp = this.getCampaign(campaignId);
    if (!camp) return null;
    const idx = camp.documents.findIndex(d => d.id === docId);
    if (idx === -1) return null;
    camp.documents[idx] = { ...camp.documents[idx], ...updates };
    return this.updateCampaign(campaignId, { documents: camp.documents });
  },

  // ── Reset ────────────────────────────────────────────────
  resetAll() {
    Object.values(this.KEYS).forEach(key => localStorage.removeItem(key));
  }
};

// ============================================================
// SCREENING — Trust score calculation
// ============================================================

const Screening = {
  RULES: {
    minTargetMatch: 50,    // % audience in target zone
    minEngagement: 2.0,    // % engagement rate
    maxFollowerSpike: 20,  // % 24h spike
    maxBotComments: 10     // % bot estimate
  },

  calculateEngagement(followers, avgLikes, avgComments) {
    if (!followers || followers <= 0) return 0;
    return Number((((avgLikes || 0) + (avgComments || 0)) / followers * 100).toFixed(2));
  },

  applyRules(inf, targetZone) {
    const targetMatch = inf.audienceCountries
      ? (inf.audienceCountries[targetZone] || inf.audienceCountries.SG || 0)
      : 0;

    const r1 = targetMatch >= this.RULES.minTargetMatch;
    const r2 = (inf.engagementRate || 0) >= this.RULES.minEngagement;
    const r3 = (inf.followerSpike || 0) <= this.RULES.maxFollowerSpike;
    const r4 = (inf.botComments || 0) <= this.RULES.maxBotComments;

    return { r1, r2, r3, r4, targetMatch };
  },

  computeTrustScore(rules, inf) {
    let score = 100;
    if (!rules.r1) score -= 25;
    if (!rules.r2) score -= 25;
    if (!rules.r3) score -= 20;
    if (!rules.r4) score -= 20;
    if ((inf.engagementRate || 0) > 4) score += 5;
    if ((inf.audienceCountries?.SG || 0) > 70) score += 5;
    return Math.max(0, Math.min(100, score));
  },

  isQualified(rules) {
    return rules.r1 && rules.r2 && rules.r3 && rules.r4;
  },

  getSizeCategory(followers) {
    if (followers < 10000) return 'Nano';
    if (followers < 100000) return 'Micro';
    if (followers < 1000000) return 'Macro';
    return 'Mega';
  },

  getProfileUrl(handle, platform) {
    const cleanHandle = (handle || '').replace('@', '');
    if (!cleanHandle) return '';
    const urls = {
      'Instagram': `https://instagram.com/${cleanHandle}`,
      'TikTok': `https://tiktok.com/@${cleanHandle}`,
      'YouTube': `https://youtube.com/@${cleanHandle}`,
      'Lemon8': `https://lemon8-app.com/@${cleanHandle}`,
      'XiaoHongShu': `https://xiaohongshu.com/user/${cleanHandle}`
    };
    return urls[platform] || '';
  }
};

// ============================================================
// TOAST — Notifications
// ============================================================

const Toast = {
  show(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const t = document.createElement('div');
    t.className = `toast ${type}`;
    t.textContent = message;
    container.appendChild(t);
    setTimeout(() => {
      t.classList.add('fade-out');
      setTimeout(() => t.remove(), 200);
    }, 2800);
  },
  success(msg) { this.show(msg, 'success'); },
  error(msg) { this.show(msg, 'error'); },
  info(msg) { this.show(msg, 'info'); }
};
