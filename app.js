// ============================================================
// AMPLIFY — Main App Logic
// ============================================================

let currentTab = 'overview';
let editingDocId = null;
let editingInfluencerForOutreach = null;
let currentOutreachType = 'email';

// ── INITIALIZATION ──────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  refreshUI();
  renderSteps();
});

function refreshUI() {
  const campaigns = Store.getCampaigns();
  const active = Store.getActive();

  // Populate switcher
  const switcher = document.getElementById('campaign-switcher');
  if (campaigns.length === 0) {
    switcher.innerHTML = '<option>No campaigns</option>';
    switcher.style.display = 'none';
  } else {
    switcher.style.display = 'block';
    switcher.innerHTML = campaigns.map(c =>
      `<option value="${c.id}" ${c.id === active?.id ? 'selected' : ''}>${escape(c.brand)} — ${escape(c.name)}</option>`
    ).join('');
  }

  // Show empty state if no campaigns
  if (!active) {
    document.getElementById('empty-state').style.display = 'block';
    document.getElementById('campaign-content').style.display = 'none';
    document.getElementById('campaign-pill').textContent = 'No active campaign';
    return;
  }

  document.getElementById('empty-state').style.display = 'none';
  document.getElementById('campaign-content').style.display = 'block';
  document.getElementById('campaign-pill').textContent = `${active.brand} — ${active.name}`;

  // Render based on current tab
  renderCurrentTab();
  renderSteps();
}

function renderCurrentTab() {
  if (currentTab === 'overview') renderBriefTab();
  if (currentTab === 'influencers') renderInfluencers();
  if (currentTab === 'pitches') renderPitches();
  if (currentTab === 'docs') renderDocuments();
  if (currentTab === 'outreach') renderOutreach();
}

// ── STEP INDICATOR ──────────────────────────────────────
function renderSteps() {
  const camp = Store.getActive();
  if (!camp) return;
  const stepRow = document.getElementById('steps-row');
  if (!stepRow) return;

  const steps = [
    { num: 1, label: 'Brief' },
    { num: 2, label: 'Influencers' },
    { num: 3, label: 'Pitches' },
    { num: 4, label: 'Documents' },
    { num: 5, label: 'Outreach' }
  ];

  const currentStep = camp.step || 1;

  stepRow.innerHTML = steps.map((s, i) => {
    let stateClass = 'todo';
    if (s.num < currentStep) stateClass = 'done';
    else if (s.num === currentStep) stateClass = 'active';

    const dot = `<div class="step-col"><div class="step-dot ${stateClass}">${stateClass === 'done' ? '✓' : s.num}</div><div class="step-label">${s.label}</div></div>`;
    const connector = i < steps.length - 1 ? '<div class="step-connector"></div>' : '';
    return dot + connector;
  }).join('');
}

// ── TABS ──────────────────────────────────────────────
function showTab(name) {
  ['overview', 'influencers', 'pitches', 'docs', 'outreach'].forEach((t, i) => {
    document.getElementById('tab-' + t).style.display = t === name ? 'block' : 'none';
    const tabEls = document.querySelectorAll('.tab');
    if (tabEls[i]) tabEls[i].classList.toggle('active', t === name);
  });
  currentTab = name;
  renderCurrentTab();
}

// ── CAMPAIGN MANAGEMENT ─────────────────────────────────
function openNewCampaignModal() {
  document.getElementById('new-campaign-modal').style.display = 'flex';
  setTimeout(() => document.getElementById('nc-brand').focus(), 100);
}

function closeNewCampaignModal() {
  document.getElementById('new-campaign-modal').style.display = 'none';
  document.getElementById('nc-brand').value = '';
  document.getElementById('nc-campaign').value = '';
}

function createCampaign() {
  const brand = document.getElementById('nc-brand').value.trim();
  const name = document.getElementById('nc-campaign').value.trim();
  if (!brand || !name) {
    Toast.error('Both brand and campaign name are required.');
    return;
  }
  Store.createCampaign(brand, name);
  closeNewCampaignModal();
  showTab('overview');
  refreshUI();
  Toast.success('Campaign created. Fill in the brief to continue.');
}

function switchCampaign(id) {
  Store.setActive(id);
  showTab('overview');
  refreshUI();
}

// ── BRIEF TAB ──────────────────────────────────────────
function renderBriefTab() {
  const camp = Store.getActive();
  if (!camp) return;

  if (camp.briefSaved) {
    showSummary(camp);
  } else {
    document.getElementById('summary-banner').classList.remove('show');
    document.getElementById('brief-form').style.display = 'block';
    populateBriefForm(camp);
  }
}

function populateBriefForm(camp) {
  document.getElementById('f-brand').value = camp.brand || '';
  document.getElementById('f-campaign').value = camp.name || '';
  document.getElementById('f-objective').value = camp.brief.objective || '';
  document.getElementById('f-demo').value = camp.brief.demographic || '';
  document.getElementById('f-period').value = camp.brief.period || '';
  document.getElementById('f-region').value = camp.brief.region || 'Singapore';
  document.getElementById('f-platforms').value = camp.brief.platforms || '';
  document.getElementById('f-markers').value = camp.brief.successMarkers || '';

  // Launch formats
  const selected = camp.brief.launchFormats || [];
  document.querySelectorAll('.launch-option').forEach(opt => {
    const val = opt.dataset.val;
    if (selected.includes(val) || (opt.id === 'option-others' && camp.brief.othersText)) {
      opt.classList.add('selected');
    } else {
      opt.classList.remove('selected');
    }
  });
  if (camp.brief.othersText) {
    document.getElementById('others-text').value = camp.brief.othersText;
    document.getElementById('others-input-wrap').classList.add('show');
  }

  // Render uploaded files
  renderFileChips(camp);
  ['logo', 'photos', 'videos'].forEach(type => {
    const files = camp.assets[type] || [];
    const zone = document.getElementById('zone-' + type);
    const fname = document.getElementById('fname-' + type);
    if (files.length > 0) {
      zone.classList.add('has-file');
      fname.textContent = files.length === 1 ? files[0].name : `${files.length} files uploaded`;
    } else {
      zone.classList.remove('has-file');
      fname.textContent = '';
    }
  });
}

function toggleLaunch(el) {
  el.classList.toggle('selected');
  if (el.id === 'option-others') {
    const wrap = document.getElementById('others-input-wrap');
    wrap.classList.toggle('show', el.classList.contains('selected'));
  }
}

function saveBrief() {
  const camp = Store.getActive();
  if (!camp) return;

  const brand = document.getElementById('f-brand').value.trim();
  const name = document.getElementById('f-campaign').value.trim();
  if (!brand || !name) {
    Toast.error('Brand and campaign name are required.');
    return;
  }

  // Update campaign-level brand/name
  Store.updateCampaign(camp.id, { brand, name });

  // Collect launch formats
  const selected = [...document.querySelectorAll('.launch-option.selected')];
  const formats = [];
  let othersText = '';
  selected.forEach(el => {
    if (el.id === 'option-others') {
      othersText = document.getElementById('others-text').value.trim();
      if (othersText) formats.push('Others: ' + othersText);
    } else {
      formats.push(el.dataset.val);
    }
  });

  const brief = {
    objective: document.getElementById('f-objective').value.trim(),
    demographic: document.getElementById('f-demo').value.trim(),
    period: document.getElementById('f-period').value.trim(),
    region: document.getElementById('f-region').value.trim() || 'Singapore',
    platforms: document.getElementById('f-platforms').value.trim(),
    successMarkers: document.getElementById('f-markers').value.trim(),
    launchFormats: formats,
    othersText
  };

  Store.saveBrief(camp.id, brief);
  showSummary(Store.getActive());
  refreshUI();
  Toast.success('Brief saved.');
}

function showSummary(camp) {
  document.getElementById('s-brand').textContent = camp.brand || '—';
  document.getElementById('s-campaign').textContent = camp.name || '—';
  document.getElementById('s-period').textContent = camp.brief.period || '—';
  document.getElementById('s-demo').textContent = camp.brief.demographic || '—';
  document.getElementById('s-region').textContent = camp.brief.region || '—';
  document.getElementById('s-platforms').textContent = camp.brief.platforms || '—';

  const formats = camp.brief.launchFormats || [];
  document.getElementById('s-formats').innerHTML = formats.length
    ? formats.map(f => `<span class="summary-launch-pill">${escape(f)}</span>`).join(' ')
    : '<span style="color:var(--color-text-secondary);">None selected</span>';

  document.getElementById('summary-banner').classList.add('show');
  document.getElementById('brief-form').style.display = 'none';
}

function editBrief() {
  document.getElementById('summary-banner').classList.remove('show');
  document.getElementById('brief-form').style.display = 'block';
  const camp = Store.getActive();
  populateBriefForm(camp);
}

// ── FILE UPLOADS ───────────────────────────────────────
function triggerUpload(type) {
  document.getElementById('file-' + type).click();
}

function handleFile(type, input) {
  const files = Array.from(input.files);
  if (!files.length) return;
  const camp = Store.getActive();
  if (!camp) return;

  const MAX_SIZE = 2 * 1024 * 1024; // 2MB per file
  const oversized = files.find(f => f.size > MAX_SIZE);
  if (oversized) {
    Toast.error(`File too large: ${oversized.name}. Max 2MB per file for POC.`);
    return;
  }

  Store.clearAssets(camp.id, type);

  let processed = 0;
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = (e) => {
      Store.saveAsset(camp.id, type, {
        name: file.name,
        size: file.size,
        mime: file.type,
        data: e.target.result
      });
      processed++;
      if (processed === files.length) {
        document.getElementById('zone-' + type).classList.add('has-file');
        document.getElementById('fname-' + type).textContent =
          files.length === 1 ? files[0].name : `${files.length} files uploaded`;
        renderFileChips(Store.getActive());
        Toast.success(`${type} uploaded.`);
      }
    };
    reader.readAsDataURL(file);
  });

  input.value = '';
}

function renderFileChips(camp) {
  const area = document.getElementById('file-list-area');
  if (!camp) { area.innerHTML = ''; return; }
  const all = [
    ...(camp.assets.logo || []).map(f => ({ f, type: 'Logo' })),
    ...(camp.assets.photos || []).map(f => ({ f, type: 'Photo' })),
    ...(camp.assets.videos || []).map(f => ({ f, type: 'Video' }))
  ];
  area.innerHTML = all.length
    ? '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:4px;">' +
      all.map(({ f, type }) =>
        `<span class="file-chip"><span style="font-size:10px;color:var(--color-text-secondary);">${type}</span> ${escape(f.name)}</span>`
      ).join('') + '</div>'
    : '';
}

// ── INFLUENCERS ────────────────────────────────────────
function toggleAddInfluencer() {
  const card = document.getElementById('add-influencer-card');
  card.style.display = card.style.display === 'none' ? 'block' : 'none';
  if (card.style.display === 'block') {
    setTimeout(() => document.getElementById('inf-handle').focus(), 100);
  }
}

function openProfileUrl() {
  const handle = document.getElementById('inf-handle').value.trim();
  const platform = document.getElementById('inf-platform').value;
  const url = Screening.getProfileUrl(handle, platform);
  if (url) window.open(url, '_blank');
  else Toast.error('Enter a handle first.');
}

function updateLivePreview() {
  const followers = parseFloat(document.getElementById('inf-followers').value) || 0;
  const avgLikes = parseFloat(document.getElementById('inf-avglikes').value) || 0;
  const avgComments = parseFloat(document.getElementById('inf-avgcomments').value) || 0;
  const audSG = parseFloat(document.getElementById('inf-aud-sg').value) || 0;
  const audRegion = parseFloat(document.getElementById('inf-aud-region').value) || 0;
  const audOther = parseFloat(document.getElementById('inf-aud-other').value) || 0;
  const spike = parseFloat(document.getElementById('inf-spike').value) || 0;
  const bots = parseFloat(document.getElementById('inf-bots').value) || 0;

  const totalAud = audSG + audRegion + audOther;
  const sumEl = document.getElementById('aud-sum');
  sumEl.textContent = `Total: ${totalAud}%`;
  sumEl.style.color = totalAud === 100 ? '#0F6E56' : (totalAud > 0 ? '#993C1D' : 'var(--color-text-secondary)');

  const engagement = Screening.calculateEngagement(followers, avgLikes, avgComments);

  // Use SG as default target unless campaign has different region
  const camp = Store.getActive();
  const targetZone = (camp?.brief?.region || 'Singapore').includes('Singapore') ? 'SG' : 'SG';

  const inf = {
    engagementRate: engagement,
    audienceCountries: { SG: audSG, REGION: audRegion, OTHER: audOther },
    followerSpike: spike,
    botComments: bots
  };

  const rules = Screening.applyRules(inf, targetZone);
  const score = Screening.computeTrustScore(rules, inf);

  document.getElementById('live-score').textContent = followers > 0 ? score : '—';

  const bar = document.getElementById('live-bar');
  bar.style.width = (followers > 0 ? score : 0) + '%';
  bar.classList.remove('med', 'low');
  if (score < 60) bar.classList.add('low');
  else if (score < 80) bar.classList.add('med');

  const ruleEls = [
    { id: 'rule-1', pass: rules.r1 },
    { id: 'rule-2', pass: rules.r2 },
    { id: 'rule-3', pass: rules.r3 },
    { id: 'rule-4', pass: rules.r4 }
  ];
  ruleEls.forEach(r => {
    const el = document.getElementById(r.id);
    el.classList.remove('pass', 'fail');
    if (followers > 0) {
      el.classList.add(r.pass ? 'pass' : 'fail');
      el.querySelector('.rule-icon').textContent = r.pass ? '✓' : '✕';
    } else {
      el.querySelector('.rule-icon').textContent = '○';
    }
  });
}

function saveInfluencer() {
  const camp = Store.getActive();
  if (!camp) return;

  const name = document.getElementById('inf-name').value.trim();
  const handle = document.getElementById('inf-handle').value.trim();
  const platform = document.getElementById('inf-platform').value;
  const zone = document.getElementById('inf-zone').value;
  const followers = parseFloat(document.getElementById('inf-followers').value) || 0;
  const avgLikes = parseFloat(document.getElementById('inf-avglikes').value) || 0;
  const avgComments = parseFloat(document.getElementById('inf-avgcomments').value) || 0;
  const audSG = parseFloat(document.getElementById('inf-aud-sg').value) || 0;
  const audRegion = parseFloat(document.getElementById('inf-aud-region').value) || 0;
  const audOther = parseFloat(document.getElementById('inf-aud-other').value) || 0;
  const spike = parseFloat(document.getElementById('inf-spike').value) || 0;
  const bots = parseFloat(document.getElementById('inf-bots').value) || 0;
  const niches = document.getElementById('inf-niches').value.split(',').map(s => s.trim()).filter(Boolean);
  const email = document.getElementById('inf-email').value.trim();

  if (!name || !handle) {
    Toast.error('Name and handle are required.');
    return;
  }
  if (followers <= 0) {
    Toast.error('Follower count must be greater than 0.');
    return;
  }

  const audienceCountries = {};
  audienceCountries[zone] = audSG; // map to detected zone
  audienceCountries.SG = audSG;
  audienceCountries.REGION = audRegion;
  audienceCountries.OTHER = audOther;

  const engagement = Screening.calculateEngagement(followers, avgLikes, avgComments);

  const inf = {
    name, handle, platform,
    zone, country: zoneToCountry(zone), flag: zoneToFlag(zone),
    profileUrl: Screening.getProfileUrl(handle, platform),
    followers, avgLikes, avgComments,
    engagementRate: engagement,
    audienceCountries,
    followerSpike: spike,
    botComments: bots,
    niches,
    contactEmail: email,
    selected: false,
    outreachStatus: 'not_sent',
    outreachChannel: '',
    outreachSentDate: null,
    replyDate: null,
    notes: ''
  };

  // Determine target zone from campaign region
  const targetZone = camp.brief.region.includes('Singapore') ? 'SG' : zone;
  const rules = Screening.applyRules(inf, targetZone);
  inf.trustScore = Screening.computeTrustScore(rules, inf);
  inf.qualified = Screening.isQualified(rules);
  inf.size = Screening.getSizeCategory(followers);

  Store.addInfluencer(camp.id, inf);
  clearAddInfluencerForm();
  renderInfluencers();
  Toast.success('Influencer added with trust score ' + inf.trustScore + '.');
}

function clearAddInfluencerForm() {
  ['inf-handle', 'inf-name', 'inf-followers', 'inf-avglikes', 'inf-avgcomments',
    'inf-aud-sg', 'inf-aud-region', 'inf-aud-other', 'inf-niches', 'inf-email'].forEach(id => {
    document.getElementById(id).value = '';
  });
  document.getElementById('inf-spike').value = 0;
  document.getElementById('inf-bots').value = 0;
  document.getElementById('aud-sum').textContent = 'Total: 0%';
  updateLivePreview();
}

function renderInfluencers() {
  const camp = Store.getActive();
  if (!camp) return;
  const all = camp.influencers || [];

  const zoneFilter = document.getElementById('filter-zone')?.value || '';
  const platformFilter = document.getElementById('filter-platform')?.value || '';
  const sizeFilter = document.getElementById('filter-size')?.value || '';
  const trustMin = parseInt(document.getElementById('filter-trust')?.value) || 0;

  const filtered = all.filter(inf =>
    (!zoneFilter || inf.zone === zoneFilter) &&
    (!platformFilter || inf.platform === platformFilter) &&
    (!sizeFilter || inf.size === sizeFilter) &&
    (inf.trustScore || 0) >= trustMin
  );

  const el = document.getElementById('influencer-list');
  if (all.length === 0) {
    el.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--color-text-secondary);">
      <div style="font-size:32px;margin-bottom:8px;">👥</div>
      <div style="font-size:14px;margin-bottom:6px;">No influencers added yet</div>
      <div style="font-size:12px;">Click <strong>+ Add Influencer</strong> above to start building your shortlist.</div>
    </div>`;
    updateSelectionCount();
    return;
  }

  if (filtered.length === 0) {
    el.innerHTML = `<div style="padding:2rem;text-align:center;color:var(--color-text-secondary);font-size:14px;">No influencers match these filters.</div>`;
    updateSelectionCount();
    return;
  }

  el.innerHTML = filtered.map(inf => {
    const initials = getInitials(inf.name);
    const colors = avatarColors(inf.name);
    const trustClass = (inf.trustScore || 0) >= 80 ? '' : (inf.trustScore || 0) >= 70 ? 'med' : 'low';
    const trustBadge = (inf.trustScore || 0) >= 80 ? 'teal' : (inf.trustScore || 0) >= 70 ? 'amber' : 'coral';
    const tags = (inf.niches || []).slice(0, 3).map(t => `<span class="badge badge-purple">${escape(t)}</span>`).join('');

    return `
      <div class="influencer-row ${inf.selected ? 'is-selected' : ''}">
        <div class="avatar" style="background:${colors.bg};color:${colors.col};">${initials}</div>
        <div style="flex:1;min-width:0;">
          <div class="inf-name">${escape(inf.name)}</div>
          <div class="inf-handle">${escape(inf.handle)} · ${inf.platform}</div>
          <div class="inf-meta">
            <span class="stat-chip">${formatNum(inf.followers)} followers</span>
            <span class="stat-chip">${(inf.engagementRate || 0).toFixed(1)}% eng</span>
            <span class="badge badge-${trustBadge}">Trust ${inf.trustScore || 0}</span>
            <span class="badge badge-gray">${inf.size || ''}</span>
            ${tags}
            <span class="badge badge-blue">${inf.flag || '🌐'} ${inf.country || ''}</span>
          </div>
          <div class="trust-bar"><div class="trust-fill ${trustClass}" style="width:${inf.trustScore || 0}%"></div></div>
        </div>
        <div class="inf-actions">
          ${inf.profileUrl ? `<button class="btn-sm" onclick="window.open('${inf.profileUrl}', '_blank')">↗</button>` : ''}
          <button class="btn-sm ${inf.selected ? 'btn-approve' : ''}" onclick="toggleSelectInfluencer('${inf.id}')">${inf.selected ? '✓ Selected' : 'Select'}</button>
          <button class="btn-sm btn-reject" onclick="removeInfluencer('${inf.id}')">Remove</button>
        </div>
      </div>`;
  }).join('');

  updateSelectionCount();
}

function toggleSelectInfluencer(id) {
  const camp = Store.getActive();
  const inf = camp.influencers.find(i => i.id === id);
  if (!inf) return;
  Store.updateInfluencer(camp.id, id, { selected: !inf.selected });
  renderInfluencers();
}

function removeInfluencer(id) {
  if (!confirm('Remove this influencer?')) return;
  const camp = Store.getActive();
  Store.deleteInfluencer(camp.id, id);
  renderInfluencers();
  Toast.info('Influencer removed.');
}

function updateSelectionCount() {
  const camp = Store.getActive();
  if (!camp) return;
  const count = (camp.influencers || []).filter(i => i.selected).length;
  const el = document.getElementById('selection-count');
  if (el) el.textContent = `${count} selected`;
}

function confirmSelection() {
  const camp = Store.getActive();
  if (!camp) return;
  const selected = camp.influencers.filter(i => i.selected);
  if (selected.length === 0) {
    Toast.error('Select at least one influencer to continue.');
    return;
  }
  if (camp.step < 3) Store.updateCampaign(camp.id, { step: 3 });
  showTab('pitches');
  Toast.success(`${selected.length} influencer${selected.length > 1 ? 's' : ''} confirmed.`);
}

// ── PITCHES ────────────────────────────────────────────
function renderPitches() {
  const camp = Store.getActive();
  if (!camp) return;
  const list = document.getElementById('pitch-list');
  const pitches = camp.pitches || [];

  if (pitches.length === 0) {
    list.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--color-text-secondary);">
      <div style="font-size:32px;margin-bottom:8px;">✨</div>
      <div style="font-size:14px;margin-bottom:6px;">No pitches yet</div>
      <div style="font-size:12px;">Click "Generate pitches with AI" below to create publication-worthy pitch ideas tailored to your campaign.</div>
    </div>`;
    return;
  }

  list.innerHTML = pitches.map((p, i) => `
    <div class="pitch-row">
      <div class="pitch-num">${i + 1}</div>
      <div style="flex:1;">
        <div class="pitch-title">${escape(p.headline)}</div>
        <div class="pitch-pub">${(p.publications || []).map(escape).join(', ')} · <span class="badge badge-purple">${escape(p.niche || '')}</span></div>
      </div>
      <button class="btn-sm" onclick="editPitch('${p.id}')">Edit</button>
      <button class="btn-sm btn-reject" onclick="deletePitch('${p.id}')">×</button>
    </div>
  `).join('');
}

async function generatePitches() {
  const camp = Store.getActive();
  if (!camp) return;
  if (!camp.briefSaved) {
    Toast.error('Save your campaign brief first.');
    return;
  }
  if (!AI.isConfigured()) {
    Toast.error('Add your Grok API key in Settings to generate pitches.');
    return;
  }

  const list = document.getElementById('pitch-list');
  list.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--color-text-secondary);">
    <div style="font-size:24px;margin-bottom:8px;">✨</div>
    <div>Generating pitches with AI…</div>
  </div>`;

  const result = await AI.generatePitches(camp);
  if (result.error) {
    Toast.error(result.error);
    renderPitches();
    return;
  }

  const newPitches = (result.content?.pitches || []).map((p, i) => ({
    id: 'pitch-' + Date.now() + '-' + i,
    headline: p.headline,
    publications: p.publications || [],
    niche: p.niche || 'Lifestyle'
  }));

  // Append to existing pitches
  const existing = camp.pitches || [];
  Store.setPitches(camp.id, [...existing, ...newPitches]);

  if (camp.step < 4) Store.updateCampaign(camp.id, { step: 4 });
  renderSteps();
  renderPitches();
  Toast.success(`${newPitches.length} pitches generated.`);
}

function editPitch(id) {
  const camp = Store.getActive();
  const pitch = camp.pitches.find(p => p.id === id);
  if (!pitch) return;
  const newHeadline = prompt('Edit pitch headline:', pitch.headline);
  if (newHeadline && newHeadline !== pitch.headline) {
    Store.updatePitch(camp.id, id, { headline: newHeadline });
    renderPitches();
    Toast.success('Pitch updated.');
  }
}

function deletePitch(id) {
  if (!confirm('Delete this pitch?')) return;
  const camp = Store.getActive();
  const remaining = camp.pitches.filter(p => p.id !== id);
  Store.setPitches(camp.id, remaining);
  renderPitches();
}

// ── DOCUMENTS ──────────────────────────────────────────
function renderDocuments() {
  const camp = Store.getActive();
  if (!camp) return;
  const list = document.getElementById('doc-list');
  const docs = camp.documents || [];

  if (docs.length === 0) {
    list.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--color-text-secondary);">
      <div style="font-size:32px;margin-bottom:8px;">📄</div>
      <div style="font-size:14px;margin-bottom:6px;">No documents yet</div>
      <div style="font-size:12px;">Click "Generate documents with AI" to create media releases, fact sheets, and invites.</div>
    </div>`;
    return;
  }

  const iconMap = { release: '📄', factsheet: '📋', invite: '✉️', bespoke: '🎟️' };
  list.innerHTML = docs.map(d => `
    <div class="doc-row" onclick="openDocModal('${d.id}')">
      <div class="doc-icon">${iconMap[d.type] || '📄'}</div>
      <div style="flex:1;">
        <div class="doc-name">${escape(d.name)}</div>
        <div class="doc-meta">${escape(d.meta || 'AI-generated · Click to review')}</div>
      </div>
      <span class="badge badge-${d.status === 'approved' ? 'teal' : 'amber'}">${d.status === 'approved' ? 'Approved' : 'Draft'}</span>
    </div>
  `).join('');
}

async function generateDocuments() {
  const camp = Store.getActive();
  if (!camp) return;
  if (!camp.briefSaved) { Toast.error('Save your campaign brief first.'); return; }
  if (!AI.isConfigured()) { Toast.error('Add your Grok API key in Settings.'); return; }
  if ((camp.pitches || []).length === 0) {
    if (!confirm('No pitches generated yet. Generate documents anyway?')) return;
  }

  const list = document.getElementById('doc-list');
  list.innerHTML = `<div style="text-align:center;padding:2rem;color:var(--color-text-secondary);">
    <div style="font-size:24px;margin-bottom:8px;">✨</div>
    <div>Generating documents with AI… This may take 30-60 seconds.</div>
  </div>`;

  const newDocs = [];

  // Media release per pitch
  for (const pitch of (camp.pitches || []).slice(0, 3)) {
    const r = await AI.generateMediaRelease(camp, pitch);
    if (r.content) {
      newDocs.push({
        id: 'doc-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
        type: 'release',
        name: `Media release — ${pitch.headline.substring(0, 50)}${pitch.headline.length > 50 ? '...' : ''}`,
        meta: 'Auto-generated · Ready for review',
        content: r.content,
        status: 'draft'
      });
    }
  }

  // Fact sheet
  const fs = await AI.generateFactSheet(camp);
  if (fs.content) {
    newDocs.push({
      id: 'doc-' + Date.now() + '-fs',
      type: 'factsheet',
      name: `Fact sheet — ${camp.name}`,
      meta: 'Key features, audience, pricing',
      content: fs.content,
      status: 'draft'
    });
  }

  // Media invite
  const mi = await AI.generateMediaInvite(camp);
  if (mi.content) {
    newDocs.push({
      id: 'doc-' + Date.now() + '-mi',
      type: 'invite',
      name: `Media invite — ${camp.name}`,
      meta: 'For media & press attendees',
      content: mi.content,
      status: 'draft'
    });
  }

  // Bespoke invite
  const bi = await AI.generateBespokeInvite(camp);
  if (bi.content) {
    newDocs.push({
      id: 'doc-' + Date.now() + '-bi',
      type: 'bespoke',
      name: `Bespoke invite — ${camp.name}`,
      meta: 'For VIPs & select influencers',
      content: bi.content,
      status: 'draft'
    });
  }

  if (newDocs.length === 0) {
    Toast.error('AI generation failed. Check your key in Settings.');
    renderDocuments();
    return;
  }

  const existing = camp.documents || [];
  Store.setDocuments(camp.id, [...existing, ...newDocs]);
  if (camp.step < 5) Store.updateCampaign(camp.id, { step: 5 });
  renderSteps();
  renderDocuments();
  Toast.success(`${newDocs.length} documents generated.`);
}

function openDocModal(id) {
  const camp = Store.getActive();
  const doc = camp.documents.find(d => d.id === id);
  if (!doc) return;
  editingDocId = id;
  document.getElementById('doc-modal-title').textContent = doc.name;
  document.getElementById('doc-modal-content').value = doc.content;
  document.getElementById('doc-modal').style.display = 'flex';
}

function closeDocModal() {
  document.getElementById('doc-modal').style.display = 'none';
  editingDocId = null;
}

function saveDocChanges() {
  if (!editingDocId) return;
  const camp = Store.getActive();
  const newContent = document.getElementById('doc-modal-content').value;
  Store.updateDocument(camp.id, editingDocId, { content: newContent });
  closeDocModal();
  Toast.success('Document saved.');
}

function copyDocContent() {
  const text = document.getElementById('doc-modal-content').value;
  navigator.clipboard.writeText(text).then(() => Toast.success('Copied to clipboard.'));
}

function downloadDoc() {
  const camp = Store.getActive();
  const doc = camp.documents.find(d => d.id === editingDocId);
  if (!doc) return;
  const text = document.getElementById('doc-modal-content').value;
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = doc.name.replace(/[^a-z0-9]/gi, '_') + '.txt';
  a.click();
  URL.revokeObjectURL(url);
}

async function regenerateDoc() {
  const camp = Store.getActive();
  const doc = camp.documents.find(d => d.id === editingDocId);
  if (!doc || !AI.isConfigured()) {
    Toast.error('AI not configured.');
    return;
  }

  Toast.info('Regenerating…');
  let result;
  if (doc.type === 'release') {
    const pitch = (camp.pitches || [])[0] || { headline: doc.name, niche: 'Lifestyle' };
    result = await AI.generateMediaRelease(camp, pitch);
  } else if (doc.type === 'factsheet') {
    result = await AI.generateFactSheet(camp);
  } else if (doc.type === 'invite') {
    result = await AI.generateMediaInvite(camp);
  } else if (doc.type === 'bespoke') {
    result = await AI.generateBespokeInvite(camp);
  }

  if (result?.content) {
    document.getElementById('doc-modal-content').value = result.content;
    Store.updateDocument(camp.id, editingDocId, { content: result.content });
    Toast.success('Regenerated.');
  } else {
    Toast.error(result?.error || 'Regeneration failed.');
  }
}

function approveAllDocs() {
  const camp = Store.getActive();
  if (!camp || !camp.documents.length) return;
  camp.documents.forEach(d => Store.updateDocument(camp.id, d.id, { status: 'approved' }));
  renderDocuments();
  Toast.success('All documents approved.');
}

// ── OUTREACH ───────────────────────────────────────────
function renderOutreach() {
  const camp = Store.getActive();
  if (!camp) return;
  const selected = (camp.influencers || []).filter(i => i.selected);

  // Stats
  const contacted = selected.filter(i => i.outreachStatus !== 'not_sent').length;
  const replied = selected.filter(i => ['replied', 'accepted', 'declined'].includes(i.outreachStatus)).length;
  const declined = selected.filter(i => i.outreachStatus === 'declined').length;
  const noReply = selected.filter(i => {
    if (i.outreachStatus !== 'sent' || !i.outreachSentDate) return false;
    const days = (Date.now() - new Date(i.outreachSentDate).getTime()) / (1000 * 60 * 60 * 24);
    return days >= 5;
  }).length;

  document.getElementById('stat-contacted').textContent = contacted;
  document.getElementById('stat-replied').textContent = replied;
  document.getElementById('stat-noreply').textContent = noReply;
  document.getElementById('stat-declined').textContent = declined;

  // List
  const list = document.getElementById('outreach-list');
  if (selected.length === 0) {
    list.innerHTML = `<div style="text-align:center;padding:1.5rem;color:var(--color-text-secondary);font-size:13px;">
      No influencers selected for outreach. Go to Influencer Discovery and select your shortlist.
    </div>`;
    return;
  }

  list.innerHTML = selected.map(inf => {
    const statusOptions = ['not_sent', 'sent', 'replied', 'accepted', 'declined'];
    const statusLabels = {
      not_sent: 'Not Sent',
      sent: 'Sent',
      replied: 'Replied',
      accepted: 'Accepted',
      declined: 'Declined'
    };
    const statusBadgeColor = {
      not_sent: 'gray',
      sent: 'amber',
      replied: 'blue',
      accepted: 'teal',
      declined: 'coral'
    }[inf.outreachStatus] || 'gray';

    const colors = avatarColors(inf.name);
    return `
      <div class="outreach-row">
        <div class="avatar" style="background:${colors.bg};color:${colors.col};width:36px;height:36px;font-size:12px;">${getInitials(inf.name)}</div>
        <div style="flex:1;min-width:0;">
          <div class="inf-name">${escape(inf.name)}</div>
          <div class="inf-handle">${escape(inf.handle)} · ${inf.platform}</div>
          ${inf.outreachSentDate ? `<div style="font-size:11px;color:var(--color-text-secondary);margin-top:2px;">Sent ${formatDate(inf.outreachSentDate)}</div>` : ''}
        </div>
        <select class="outreach-status-select" onchange="updateOutreachStatus('${inf.id}', this.value)">
          ${statusOptions.map(s => `<option value="${s}" ${inf.outreachStatus === s ? 'selected' : ''}>${statusLabels[s]}</option>`).join('')}
        </select>
        <span class="badge badge-${statusBadgeColor}">${statusLabels[inf.outreachStatus]}</span>
        <button class="btn-sm" onclick="openOutreachModal('${inf.id}')">Compose</button>
      </div>
    `;
  }).join('');

  // Update follow-up schedule status
  document.getElementById('initial-meta').textContent = contacted > 0 ? `Sent to ${contacted} influencer${contacted > 1 ? 's' : ''}` : 'Send to selected influencers from outreach panel above';
  document.getElementById('initial-status').textContent = contacted > 0 ? 'Sent' : 'Awaiting';
  document.getElementById('initial-status').className = 'badge badge-' + (contacted > 0 ? 'teal' : 'gray');
  document.getElementById('follow1-status').textContent = noReply > 0 ? `${noReply} due` : 'Auto-flag';
  document.getElementById('follow1-status').className = 'badge badge-' + (noReply > 0 ? 'amber' : 'gray');
}

function updateOutreachStatus(infId, newStatus) {
  const camp = Store.getActive();
  const updates = { outreachStatus: newStatus };

  if (newStatus === 'sent' && !camp.influencers.find(i => i.id === infId).outreachSentDate) {
    updates.outreachSentDate = new Date().toISOString();
  }
  if (['replied', 'accepted', 'declined'].includes(newStatus)) {
    updates.replyDate = new Date().toISOString();
  }

  Store.updateInfluencer(camp.id, infId, updates);
  renderOutreach();
}

function openOutreachModal(infId) {
  editingInfluencerForOutreach = infId;
  currentOutreachType = 'email';
  switchOutreachType('email');
  document.getElementById('outreach-subject').value = '';
  document.getElementById('outreach-body').value = '';

  const camp = Store.getActive();
  const inf = camp.influencers.find(i => i.id === infId);
  document.getElementById('outreach-modal-title').textContent = `Outreach — ${inf.name}`;
  document.getElementById('outreach-modal').style.display = 'flex';
}

function closeOutreachModal() {
  document.getElementById('outreach-modal').style.display = 'none';
  editingInfluencerForOutreach = null;
}

function switchOutreachType(type) {
  currentOutreachType = type;
  ['email', 'dm', 'followup'].forEach(t => {
    document.getElementById('tab-' + t).classList.toggle('active', t === type);
  });
  document.getElementById('email-fields').style.display = (type === 'dm') ? 'none' : 'block';
  document.getElementById('open-profile-btn').style.display = (type === 'dm') ? 'inline-block' : 'none';
}

async function generateOutreachAI() {
  if (!AI.isConfigured()) {
    Toast.error('Configure AI in Settings first.');
    return;
  }
  const camp = Store.getActive();
  const inf = camp.influencers.find(i => i.id === editingInfluencerForOutreach);
  if (!inf) return;

  Toast.info('Generating with AI…');
  let result;
  if (currentOutreachType === 'email') {
    result = await AI.generateOutreachEmail(camp, inf);
  } else if (currentOutreachType === 'dm') {
    result = await AI.generateDM(camp, inf);
  } else if (currentOutreachType === 'followup') {
    result = await AI.generateFollowUp(camp, inf);
  }

  if (result?.error) { Toast.error(result.error); return; }

  if (currentOutreachType === 'dm') {
    document.getElementById('outreach-body').value = result.content;
  } else {
    document.getElementById('outreach-subject').value = result.content?.subject || '';
    document.getElementById('outreach-body').value = result.content?.body || '';
  }
  Toast.success('Generated.');
}

function copyOutreach() {
  const subject = document.getElementById('outreach-subject').value;
  const body = document.getElementById('outreach-body').value;
  const text = currentOutreachType === 'dm' ? body : `Subject: ${subject}\n\n${body}`;
  navigator.clipboard.writeText(text).then(() => Toast.success('Copied.'));
}

function openInEmail() {
  const camp = Store.getActive();
  const inf = camp.influencers.find(i => i.id === editingInfluencerForOutreach);
  if (!inf) return;
  const to = inf.contactEmail || '';
  const subject = encodeURIComponent(document.getElementById('outreach-subject').value);
  const body = encodeURIComponent(document.getElementById('outreach-body').value);
  window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
}

function openProfileForDM() {
  const camp = Store.getActive();
  const inf = camp.influencers.find(i => i.id === editingInfluencerForOutreach);
  if (inf?.profileUrl) {
    window.open(inf.profileUrl, '_blank');
    copyOutreach();
  }
}

function markAsSent() {
  if (!editingInfluencerForOutreach) return;
  const camp = Store.getActive();
  const channel = currentOutreachType === 'dm' ? 'dm' : (currentOutreachType === 'followup' ? 'followup' : 'email');
  Store.updateInfluencer(camp.id, editingInfluencerForOutreach, {
    outreachStatus: 'sent',
    outreachSentDate: new Date().toISOString(),
    outreachChannel: channel
  });
  closeOutreachModal();
  renderOutreach();
  Toast.success('Marked as sent.');
}

// ── SETTINGS ────────────────────────────────────────────
function openSettings() {
  document.getElementById('ai-key-input').value = AI.getKey();
  updateAIStatus();
  document.getElementById('settings-modal').style.display = 'flex';
}

function closeSettings() {
  document.getElementById('settings-modal').style.display = 'none';
}

function saveSettings() {
  const key = document.getElementById('ai-key-input').value.trim();
  AI.setKey(key);
  updateAIStatus();
  Toast.success(key ? 'AI key saved.' : 'AI key removed.');
}

function updateAIStatus() {
  const status = document.getElementById('ai-status');
  if (AI.isConfigured()) {
    status.innerHTML = '<span style="color:#0F6E56;">● Key set</span>';
  } else {
    status.innerHTML = '<span style="color:var(--color-text-secondary);">○ No key — AI features disabled</span>';
  }
}

async function testAI() {
  const status = document.getElementById('ai-status');
  status.innerHTML = '<span style="color:var(--color-text-secondary);">Testing…</span>';
  const key = document.getElementById('ai-key-input').value.trim();
  if (!key) { status.innerHTML = '<span style="color:#993C1D;">Add a key first.</span>'; return; }
  AI.setKey(key);
  const result = await AI.test();
  if (result.error) {
    status.innerHTML = `<span style="color:#993C1D;">✕ ${escape(result.error)}</span>`;
  } else {
    status.innerHTML = '<span style="color:#0F6E56;">✓ Connected — AI is working.</span>';
  }
}

function resetAllData() {
  if (!confirm('This permanently deletes ALL campaigns, influencers, and content. Continue?')) return;
  if (!confirm('Are you sure? This cannot be undone.')) return;
  Store.resetAll();
  closeSettings();
  refreshUI();
  Toast.info('All data cleared.');
  setTimeout(() => location.reload(), 600);
}

// ── HELPERS ────────────────────────────────────────────
function escape(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function formatNum(n) {
  n = Number(n) || 0;
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return n.toString();
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' });
}

function getInitials(name) {
  return (name || '').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
}

function avatarColors(name) {
  const palette = [
    { bg: '#FAEEDA', col: '#854F0B' },
    { bg: '#E1F5EE', col: '#0F6E56' },
    { bg: '#EEEDFE', col: '#534AB7' },
    { bg: '#FAECE7', col: '#993C1D' },
    { bg: '#E6F1FB', col: '#185FA5' },
    { bg: '#EAF3DE', col: '#3B6D11' }
  ];
  let hash = 0;
  for (const c of (name || '')) hash = (hash * 31 + c.charCodeAt(0)) | 0;
  return palette[Math.abs(hash) % palette.length];
}

function zoneToCountry(zone) {
  return ({
    SG: 'Singapore', MY: 'Malaysia', ID: 'Indonesia', TH: 'Thailand',
    PH: 'Philippines', AU: 'Australia', US: 'United States', UK: 'United Kingdom',
    HK: 'Hong Kong', JP: 'Japan', KR: 'Korea'
  })[zone] || zone;
}

function zoneToFlag(zone) {
  return ({
    SG: '🇸🇬', MY: '🇲🇾', ID: '🇮🇩', TH: '🇹🇭', PH: '🇵🇭',
    AU: '🇦🇺', US: '🇺🇸', UK: '🇬🇧', HK: '🇭🇰', JP: '🇯🇵', KR: '🇰🇷'
  })[zone] || '🌐';
}
