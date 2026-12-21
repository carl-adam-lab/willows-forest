/* ==========================================================================
   Willow's Enchanted Forest — v2.5 Living Storybook State Machine
   - Word-tap tactile chips on both Spellbook prompts & Signpost plaques
   - Option A wooden signposts (words chime, destination medallion walks)
   - Pip firefly companion with gentle 13s idle nudge
   - Willow Magic Lantern Pulse + 1 hidden secret per clearing
   - Samorost-style bystander micro-reactions + optional wand charge
   - Synced 2-beat wand beam -> persistent physical world transformation
   - Active Stop 5 Cauldron Brewing Finale + backward-compatible localStorage
   ========================================================================== */

(function () {
  const SAVE_KEY = 'willows_forest_save_v1';
  const TIME_BY_STOP = ['morning', 'dappled', 'midday', 'golden', 'starlight'];

  /* Crisp inline SVG destination motifs for wooden signposts & trail map */
  const MOTIF_SVGS = {
    gate: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 26V14a9 9 0 0 1 18 0v12"/><path d="M12 26V10M16 26V7M20 26V10"/><path d="M6 20h20"/></svg>`,
    mushrooms: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 18a11 11 0 0 1 22 0H5z"/><path d="M13 18v7a3 3 0 0 0 6 0v-7"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="13" r="1.1" fill="currentColor"/></svg>`,
    oak: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M16 27v-8M12 27h8M16 22l-3-2M16 21l3-2"/><path d="M11 20a5 5 0 0 1-3-8.5A6 6 0 0 1 19 6.5a5.5 5.5 0 0 1 5.5 5.5 4.8 4.8 0 0 1-2.5 8H11z"/></svg>`,
    brook: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19c2-7 22-7 24 0"/><path d="M6 19v4M26 19v4"/><path d="M5 25c3-2 6 2 9 0s6 2 9 0 3 1 4 0"/></svg>`,
    owl: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 6a9 9 0 1 0 4 15 7 7 0 1 1-4-15z"/><circle cx="11" cy="11" r="1.2" fill="currentColor"/></svg>`,
    cauldron: `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 14h18a8 8 0 0 1-16 0z"/><path d="M10 14c1-2 11-2 12 0"/><path d="M11 25l-2 2M21 25l2 2"/><circle cx="14" cy="8" r="1.4"/><circle cx="19" cy="6" r="1.1"/></svg>`
  };

  const els = {
    stage: document.getElementById('stage'),
    backdropA: document.getElementById('backdrop-a'),
    backdropB: document.getElementById('backdrop-b'),
    worldFxLayer: document.getElementById('world-fx-layer'),
    secretLayer: document.getElementById('secret-layer'),
    objectsLayer: document.getElementById('objects-layer'),
    friendsLayer: document.getElementById('friends-layer'),
    witchActor: document.getElementById('witch-actor'),
    carriedSlot: document.getElementById('carried-slot'),
    magicCanvas: document.getElementById('magic-canvas'),
    brewTray: document.getElementById('brew-tray'),
    forkOverlay: document.getElementById('fork-overlay'),
    trailMapStrip: document.getElementById('trail-map-strip'),
    forkChoices: document.getElementById('fork-choices'),
    trailProgress: document.getElementById('trail-progress'),
    keepsakeStrip: document.getElementById('keepsake-strip'),
    secretCountText: document.getElementById('secret-count-text'),
    modePill: document.getElementById('mode-pill'),
    btnPulse: document.getElementById('btn-pulse'),
    btnMusic: document.getElementById('btn-music'),
    musicIcon: document.getElementById('music-icon'),
    btnReset: document.getElementById('btn-reset'),
    spellbookWrap: document.getElementById('spellbook-wrap'),
    sceneBadge: document.getElementById('scene-badge'),
    spellbookPrompt: document.getElementById('spellbook-prompt'),
    spellTierDots: document.getElementById('spell-tier-dots'),
    toast: document.getElementById('toast'),
    titleScreen: document.getElementById('title-screen'),
    btnStart: document.getElementById('btn-start'),
    btnContinue: document.getElementById('btn-continue'),
    btnNewFromTitle: document.getElementById('btn-new-from-title'),
    btnRemixFromTitle: document.getElementById('btn-remix-from-title'),
    finaleScreen: document.getElementById('finale-screen'),
    finaleStats: document.getElementById('finale-stats'),
    finaleSatchel: document.getElementById('finale-satchel'),
    finaleMessage: document.getElementById('finale-message'),
    btnPlayRemix: document.getElementById('btn-play-remix'),
    btnReplayStory: document.getElementById('btn-replay-story')
  };

  const magic = new window.MagicEngine(els.magicCanvas);
  const audio = window.WoodlandAudio;

  let activeBackdrop = 'a';
  let currentScene = null;
  let carriedSpriteId = null;
  let isBusy = false;
  let walkInterval = null;
  let toastTimer = null;
  let idleTimer = null;
  let brewQueue = [];
  let brewTotal = 0;

  // Gentle optional press-and-hold wand charge
  let chargeStartTimer = null;
  let chargeTickInterval = null;
  let chargeLevel = 0;

  let state = loadState();

  function defaultState() {
    return {
      mode: 'story', // 'story' | 'remix'
      stopIndex: 0,  // 0..4 (5 stops total)
      currentClearingId: 'gate',
      visited: ['gate'],
      satchel: [],
      keepsakes: [],
      secretsFound: [],
      storyCompleted: false,
      remixCompletedCount: 0,
      muted: false,
      started: false
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      const merged = Object.assign(defaultState(), parsed);
      if (!Array.isArray(merged.keepsakes)) merged.keepsakes = [];
      if (!Array.isArray(merged.secretsFound)) merged.secretsFound = [];
      if (!Array.isArray(merged.satchel)) merged.satchel = [];
      if (!Array.isArray(merged.visited)) merged.visited = ['gate'];
      return merged;
    } catch (_) {
      return defaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    } catch (_) {
      // Ignore storage quota / private browsing errors gracefully
    }
  }

  function showToast(msg) {
    els.toast.textContent = msg;
    els.toast.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.classList.add('hidden');
    }, 2400);
  }

  /* ========================================================================
     Subtle Ambient Parallax Drift (Clamped ±1.1% backdrop / ±2.2% ferns)
     ======================================================================== */
  let targetPx = 0;
  let targetPy = 0;
  let curPx = 0;
  let curPy = 0;

  window.addEventListener('pointermove', (e) => {
    const w = window.innerWidth || 1024;
    const h = window.innerHeight || 768;
    targetPx = Math.max(-1, Math.min(1, (e.clientX / w - 0.5) * 1.4));
    targetPy = Math.max(-1, Math.min(1, (e.clientY / h - 0.5) * 1.2));
  }, { passive: true });

  function updateParallax(now) {
    if (!document.hidden) {
      const driftX = Math.sin(now * 0.00028) * 0.35;
      const driftY = Math.cos(now * 0.00021) * 0.25;
      curPx += (targetPx + driftX - curPx) * 0.04;
      curPy += (targetPy + driftY - curPy) * 0.04;
      els.stage.style.setProperty('--px', curPx.toFixed(3));
      els.stage.style.setProperty('--py', curPy.toFixed(3));
    }
    requestAnimationFrame(updateParallax);
  }
  requestAnimationFrame(updateParallax);

  /* ========================================================================
     Tactile Word-Tap Chips (Used on BOTH Spellbook Prompts & Signposts!)
     ======================================================================== */

  function renderWordChips(container, text, onWordTap) {
    container.innerHTML = '';
    const words = String(text || '').trim().split(/\s+/).filter(Boolean);
    words.forEach((word, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'word-chip';
      btn.textContent = word;
      btn.setAttribute('aria-label', `Read word: ${word.replace(/[^a-zA-Z0-9'-]/g, '')}`);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        resetIdleTimer();
        audio.unlock();
        audio.playWordTap(idx);
        btn.classList.remove('is-lit');
        void btn.offsetWidth;
        btn.classList.add('is-lit');
        setTimeout(() => btn.classList.remove('is-lit'), 540);
        if (onWordTap) onWordTap(word, idx);
      });
      container.appendChild(btn);
    });
  }

  /* ========================================================================
     Pip Companion Idle Nudge (13s gentle scout to target)
     ======================================================================== */

  function clearIdleTimer() {
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function resetIdleTimer() {
    clearIdleTimer();
    if (!currentScene || isBusy || !els.forkOverlay.classList.contains('hidden')) return;
    if (!els.titleScreen.classList.contains('hidden') || !els.finaleScreen.classList.contains('hidden')) return;

    idleTimer = setTimeout(() => {
      if (isBusy || !currentScene) return;
      const hintId = (currentScene.carryId && !carriedSpriteId)
        ? currentScene.carryId
        : currentScene.targetId;
      const targetEl = els.objectsLayer.querySelector(`[data-sprite-id="${hintId}"]`);
      if (targetEl) {
        const pt = getElementCenter(targetEl);
        magic.nudgePipTo(pt.x, pt.y - 16);
      }
    }, 13000);
  }

  function anchorPipToWillow() {
    const wand = getWandTipPosition();
    magic.setPipAnchor(wand.x + 18, wand.y - 44);
  }

  /* ========================================================================
     Backdrop, Atmosphere, HUD & Spellbook Rendering
     ======================================================================== */

  function setBackdrop(bgUrl, animatePan) {
    const incoming = activeBackdrop === 'a' ? els.backdropB : els.backdropA;
    const outgoing = activeBackdrop === 'a' ? els.backdropA : els.backdropB;

    incoming.style.backgroundImage = `url('${bgUrl}')`;
    incoming.classList.remove('is-panning-out');
    void incoming.offsetWidth;
    incoming.classList.add('is-active');

    outgoing.classList.remove('is-active');
    if (animatePan) {
      outgoing.classList.add('is-panning-out');
    }
    activeBackdrop = activeBackdrop === 'a' ? 'b' : 'a';
  }

  function updateTimeOfDay() {
    const slot = TIME_BY_STOP[Math.max(0, Math.min(4, state.stopIndex))] || 'morning';
    els.stage.dataset.time = slot;
  }

  function renderHud() {
    // 5 trail progress beads
    els.trailProgress.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const bead = document.createElement('span');
      bead.className = 'trail-bead';
      if (i < state.stopIndex) bead.classList.add('is-done');
      else if (i === state.stopIndex) bead.classList.add('is-current');
      els.trailProgress.appendChild(bead);
    }

    // Keepsake charm cord (tappable anytime for a chime!)
    const charmIds = state.satchel.length ? state.satchel : state.keepsakes;
    els.keepsakeStrip.innerHTML = '';
    charmIds.forEach((spriteId, idx) => {
      const sp = window.ForestData.SPRITES[spriteId];
      if (!sp) return;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'keepsake-charm';
      chip.setAttribute('aria-label', sp.label);
      chip.title = sp.label;
      const img = document.createElement('img');
      img.src = sp.src;
      img.alt = sp.label;
      img.draggable = false;
      chip.appendChild(img);
      chip.addEventListener('click', () => {
        audio.unlock();
        audio.playWordTap(idx);
        const rect = chip.getBoundingClientRect();
        const st = els.magicCanvas.getBoundingClientRect();
        magic.spawnFriendlyPuff(rect.left - st.left + rect.width / 2, rect.top - st.top + rect.height / 2);
      });
      els.keepsakeStrip.appendChild(chip);
    });

    // Hidden secret counter (max 5 in a normal run; shows found count out of 5)
    els.secretCountText.textContent = `${Math.min(5, state.secretsFound.length)}/5`;

    // Mode pill
    els.modePill.classList.toggle('hidden', state.mode !== 'remix');

    // Music icon
    els.btnMusic.classList.toggle('is-muted', state.muted);
    els.musicIcon.textContent = state.muted ? '♪✕' : '♪';
  }

  function renderSpellbook(scene, overrideText) {
    els.spellbookWrap.classList.remove('hidden', 'is-dimmed');
    els.sceneBadge.textContent = `Stop ${state.stopIndex + 1} of 5 · ${scene.clearing.name}`;

    const text = overrideText || scene.prompt;
    renderWordChips(els.spellbookPrompt, text);

    els.spellTierDots.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
      const star = document.createElement('span');
      star.className = 'tier-star' + (i <= scene.tier ? ' is-lit' : '');
      star.textContent = '✦';
      els.spellTierDots.appendChild(star);
    }
  }

  /* ========================================================================
     Scene Rendering, Hidden Secrets & Stop 5 Cauldron Brew Setup
     ======================================================================== */

  function getResponsiveSize(basePx, scale) {
    const vw = window.innerWidth;
    const factor = Math.max(0.68, Math.min(1.14, vw / 1080));
    return Math.round(basePx * (scale || 1) * factor);
  }

  function buildSceneForCurrentState() {
    if (state.mode === 'remix') {
      return window.ForestData.buildRemixScene(state.currentClearingId, state.stopIndex);
    }
    return window.ForestData.getStoryScene(state.currentClearingId, state.stopIndex);
  }

  function renderSecretSpot(clearing) {
    els.secretLayer.innerHTML = '';
    if (!clearing.secret) return;
    if (state.secretsFound.includes(clearing.secret.id)) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'secret-spot';
    btn.dataset.secretId = clearing.secret.id;
    btn.style.left = `${clearing.secret.x}%`;
    btn.style.top = `${clearing.secret.y}%`;
    btn.setAttribute('aria-label', clearing.secret.label);

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.secretsFound.includes(clearing.secret.id)) return;
      audio.unlock();
      audio.playSecret();
      state.secretsFound.push(clearing.secret.id);
      saveState();

      const pt = getElementCenter(btn);
      magic.spawnSecretBurst(pt.x, pt.y);
      btn.classList.add('is-found');
      showToast(`Found: ${clearing.secret.label}!`);
      renderHud();
      resetIdleTimer();
    });

    els.secretLayer.appendChild(btn);
  }

  function setupCauldronBrewTray(scene) {
    els.brewTray.innerHTML = '';
    brewQueue = [];
    brewTotal = 0;

    if (!scene.brewMode || state.satchel.length === 0) {
      els.brewTray.classList.add('hidden');
      return;
    }

    brewQueue = state.satchel.filter((id) => id !== 'witch-cauldron');
    brewTotal = brewQueue.length;
    if (brewTotal === 0) {
      els.brewTray.classList.add('hidden');
      return;
    }

    brewQueue.forEach((spriteId, idx) => {
      const sp = window.ForestData.SPRITES[spriteId];
      if (!sp) return;
      const orb = document.createElement('button');
      orb.type = 'button';
      orb.className = 'brew-orb';
      orb.dataset.brewId = spriteId;
      orb.style.animationDelay = `${idx * 0.25}s`;
      orb.setAttribute('aria-label', `Toss ${sp.label} into cauldron`);
      const img = document.createElement('img');
      img.src = sp.src;
      img.alt = sp.label;
      img.draggable = false;
      orb.appendChild(img);
      orb.addEventListener('click', () => tossBrewItem(spriteId, orb));
      els.brewTray.appendChild(orb);
    });

    els.brewTray.classList.remove('hidden');
    renderSpellbook(scene, 'Tap your keepsakes to brew the spell!');
  }

  function tossBrewItem(spriteId, orbEl) {
    if (isBusy || !currentScene || !brewQueue.length) return;
    const idx = brewQueue.indexOf(spriteId);
    if (idx === -1) return;
    brewQueue.splice(idx, 1);

    const cauldronBtn = els.objectsLayer.querySelector('[data-sprite-id="witch-cauldron"]');
    const endPos = cauldronBtn ? getElementCenter(cauldronBtn) : { x: magic.width / 2, y: magic.height * 0.62 };
    const startPos = orbEl ? getElementCenter(orbEl) : { x: magic.width / 2, y: magic.height * 0.8 };

    if (orbEl) orbEl.classList.add('is-brewed');
    audio.unlock();
    const brewedCount = brewTotal - brewQueue.length;
    audio.playBrewDrop(brewedCount);
    glideGiftToTarget(spriteId, startPos, { x: endPos.x, y: endPos.y - 26 });

    setTimeout(() => {
      magic.spawnWorldReaction('cauldron-splash', endPos.x, endPos.y);
      if (cauldronBtn) {
        cauldronBtn.classList.remove('react-spores');
        void cauldronBtn.offsetWidth;
        cauldronBtn.classList.add('react-spores');
      }
    }, 480);

    if (brewQueue.length === 0) {
      setTimeout(() => {
        els.brewTray.classList.add('hidden');
        renderSpellbook(currentScene, currentScene.prompt);
      }, 680);
    }
    resetIdleTimer();
  }

  function renderScene(scene, isInitial) {
    currentScene = scene;
    carriedSpriteId = null;
    els.carriedSlot.innerHTML = '';
    els.friendsLayer.innerHTML = '';
    els.worldFxLayer.innerHTML = '';
    els.forkOverlay.classList.add('hidden');

    updateTimeOfDay();
    setBackdrop(scene.clearing.bg, !isInitial);
    magic.seedAmbient(scene.clearing.ambient);

    // Position little witch
    els.witchActor.style.left = `${scene.clearing.witchPos.x}%`;
    els.witchActor.style.top = `${scene.clearing.witchPos.y}%`;
    setTimeout(anchorPipToWillow, 120);

    // Hidden secret hotspot
    renderSecretSpot(scene.clearing);

    // Interactive watercolor cutouts
    els.objectsLayer.innerHTML = '';
    scene.objects.forEach((item, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'scene-object is-entering';
      btn.dataset.spriteId = item.sprite.id;
      btn.setAttribute('aria-label', item.sprite.label);
      btn.style.left = `${item.anchor.x}%`;
      btn.style.top = `${item.anchor.y}%`;
      btn.style.zIndex = String(5 + Math.round(item.anchor.y / 10));

      if (item.sprite.airborne) btn.classList.add('is-airborne');
      if (item.sprite.idle && item.sprite.idle !== 'none') {
        btn.classList.add(`idle-${item.sprite.idle}`);
      }

      const pxSize = getResponsiveSize(item.sprite.size, item.anchor.scale);
      btn.style.setProperty('--obj-size', `${pxSize}px`);

      const shadow = document.createElement('span');
      shadow.className = 'ground-shadow';

      const img = document.createElement('img');
      img.src = item.sprite.src;
      img.alt = item.sprite.label;
      img.draggable = false;

      btn.appendChild(shadow);
      btn.appendChild(img);

      // Optional gentle press-and-hold wand charge on target (instant tap never delayed!)
      const stopCharge = () => {
        clearTimeout(chargeStartTimer);
        clearInterval(chargeTickInterval);
        btn.classList.remove('is-charging');
      };

      btn.addEventListener('pointerdown', () => {
        if (isBusy || item.sprite.id !== scene.targetId) return;
        chargeLevel = 0;
        chargeStartTimer = setTimeout(() => {
          btn.classList.add('is-charging');
          let ticks = 0;
          chargeTickInterval = setInterval(() => {
            ticks++;
            chargeLevel = Math.min(1, ticks / 5);
            audio.playChargeTick(chargeLevel);
            const wand = getWandTipPosition();
            const pt = getElementCenter(btn);
            magic.spawnChargeSpark(pt.x, pt.y, wand.x, wand.y);
            if (ticks >= 6) clearInterval(chargeTickInterval);
          }, 180);
        }, 260);
      });
      btn.addEventListener('pointerup', stopCharge);
      btn.addEventListener('pointerleave', stopCharge);
      btn.addEventListener('pointercancel', stopCharge);

      btn.addEventListener('click', () => {
        const boost = chargeLevel;
        stopCharge();
        chargeLevel = 0;
        handleObjectTap(btn, item, boost);
      });

      els.objectsLayer.appendChild(btn);

      setTimeout(() => {
        btn.classList.remove('is-entering');
      }, 90 + idx * 70);
    });

    renderHud();
    renderSpellbook(scene);
    setupCauldronBrewTray(scene);
    resetIdleTimer();
  }

  /* ========================================================================
     Magic Lantern Pulse (Tap Willow or Top Sparkle Button)
     ======================================================================== */

  function triggerLanternPulse() {
    if (isBusy) return;
    audio.unlock();
    audio.playSonar();

    els.witchActor.classList.remove('is-pulsing');
    void els.witchActor.offsetWidth;
    els.witchActor.classList.add('is-pulsing');
    setTimeout(() => els.witchActor.classList.remove('is-pulsing'), 740);

    const wand = getWandTipPosition();
    magic.spawnSonarWave(wand.x, wand.y);
    magic.spawnPickupSparkles(wand.x, wand.y);

    // Reveal the hidden secret glint for ~3 seconds
    const secretEl = els.secretLayer.querySelector('.secret-spot:not(.is-found)');
    if (secretEl) {
      secretEl.classList.add('is-revealed');
      setTimeout(() => secretEl.classList.remove('is-revealed'), 3200);
    }
    resetIdleTimer();
  }

  /* ========================================================================
     Interaction Handling (2-Step, Bystander Micro-Stories, Brew & Spell)
     ======================================================================== */

  function getElementCenter(el) {
    const rect = el.getBoundingClientRect();
    const stageRect = els.magicCanvas.getBoundingClientRect();
    return {
      x: rect.left - stageRect.left + rect.width * 0.5,
      y: rect.top - stageRect.top + rect.height * 0.45
    };
  }

  function getWandTipPosition() {
    const rect = els.witchActor.getBoundingClientRect();
    const stageRect = els.magicCanvas.getBoundingClientRect();
    return {
      x: rect.left - stageRect.left + rect.width * 0.80,
      y: rect.top - stageRect.top + rect.height * 0.37
    };
  }

  function handleObjectTap(btn, item, chargeBoost) {
    if (isBusy || !currentScene) return;
    audio.unlock();
    resetIdleTimer();

    const tappedId = item.sprite.id;

    // On Stop 5 Cauldron Brewing: tapping the cauldron directly tosses the next treasure in!
    if (currentScene.brewMode && tappedId === 'witch-cauldron' && brewQueue.length > 0) {
      const nextId = brewQueue[0];
      const orbEl = els.brewTray.querySelector(`[data-brew-id="${nextId}"]`);
      tossBrewItem(nextId, orbEl);
      return;
    }

    // Case 1: 2-step "Give X to Y" pickup
    if (currentScene.carryId && tappedId === currentScene.carryId && !carriedSpriteId) {
      carriedSpriteId = tappedId;
      audio.playPickup();

      const pt = getElementCenter(btn);
      magic.spawnPickupSparkles(pt.x, pt.y);
      btn.classList.add('is-picked-up');

      const carryImg = document.createElement('img');
      carryImg.src = item.sprite.src;
      carryImg.alt = item.sprite.label;
      carryImg.draggable = false;
      els.carriedSlot.innerHTML = '';
      els.carriedSlot.appendChild(carryImg);

      const targetBtn = els.objectsLayer.querySelector(`[data-sprite-id="${currentScene.targetId}"]`);
      if (targetBtn) {
        targetBtn.classList.add('is-waiting-recipient');
        const tpt = getElementCenter(targetBtn);
        magic.nudgePipTo(tpt.x, tpt.y - 24);
      }
      renderSpellbook(currentScene, currentScene.carryFollowup);
      return;
    }

    // Case 2: Right target!
    if (tappedId === currentScene.targetId) {
      triggerSceneSuccess(btn, chargeBoost || 0);
      return;
    }

    // Case 3: Samorost-style harmless bystander micro-reaction!
    const reaction = item.sprite.reaction || 'hop';
    const sfx = item.sprite.sfx || 'chime';
    const fx = item.sprite.bystanderFx || 'leaves';

    audio.playBystander(sfx);
    const pt = getElementCenter(btn);
    magic.spawnBystanderFx(fx, pt.x, pt.y);

    const cls = `react-${reaction}`;
    btn.classList.remove(cls);
    void btn.offsetWidth;
    btn.classList.add(cls);
    setTimeout(() => btn.classList.remove(cls), 900);
  }

  function glideGiftToTarget(giftSpriteId, startPos, endPos) {
    const sp = window.ForestData.SPRITES[giftSpriteId];
    if (!sp) return;
    const flyer = document.createElement('img');
    flyer.src = sp.src;
    flyer.alt = '';
    flyer.className = 'flying-gift';
    flyer.style.left = `${startPos.x}px`;
    flyer.style.top = `${startPos.y}px`;
    els.objectsLayer.appendChild(flyer);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        flyer.style.left = `${endPos.x}px`;
        flyer.style.top = `${endPos.y - 10}px`;
        flyer.style.transform = 'translate(-50%, -50%) scale(0.72) rotate(12deg)';
      });
    });

    setTimeout(() => {
      flyer.style.opacity = '0';
      setTimeout(() => flyer.remove(), 350);
    }, 720);
  }

  function applyWorldReaction(targetBtn, targetPos, effect) {
    if (effect === 'gate-open') {
      targetBtn.classList.add('world-gate-open');
      const glow = document.createElement('div');
      glow.className = 'gate-doorway-glow';
      glow.style.left = targetBtn.style.left;
      glow.style.top = targetBtn.style.top;
      els.worldFxLayer.appendChild(glow);
      requestAnimationFrame(() => glow.classList.add('is-lit'));
      magic.spawnWorldReaction('gate-glow', targetPos.x, targetPos.y);
      return;
    }

    if (effect === 'boat-sail') {
      targetBtn.classList.add('world-boat-sail');
      magic.spawnWorldReaction('water-wake', targetPos.x, targetPos.y);
      return;
    }

    if (effect === 'lantern-bloom') {
      targetBtn.classList.add('world-lantern-bloom');
      const pool = document.createElement('div');
      pool.className = 'lantern-light-pool';
      pool.style.left = targetBtn.style.left;
      pool.style.top = targetBtn.style.top;
      els.worldFxLayer.appendChild(pool);
      requestAnimationFrame(() => pool.classList.add('is-lit'));
      magic.spawnWorldReaction('lantern-bloom', targetPos.x, targetPos.y);
      return;
    }

    if (effect === 'bridge-moss') {
      targetBtn.classList.add('world-bloom');
      const moss = document.createElement('div');
      moss.className = 'bridge-moss-glow';
      els.worldFxLayer.appendChild(moss);
      requestAnimationFrame(() => moss.classList.add('is-lit'));
      magic.spawnWorldReaction('bridge-moss', targetPos.x, targetPos.y);
      return;
    }

    if (effect === 'bloom') {
      targetBtn.classList.add('world-bloom');
      magic.spawnWorldReaction('spore-bloom', targetPos.x, targetPos.y);
      return;
    }

    if (effect === 'cauldron-finale') {
      targetBtn.classList.add('is-charmed');
      magic.spawnWorldReaction('cauldron-splash', targetPos.x, targetPos.y);
      return;
    }

    targetBtn.classList.add('is-charmed');
    magic.spawnWorldReaction('hearts-stars', targetPos.x, targetPos.y);
  }

  function triggerSceneSuccess(targetBtn, chargeBoost) {
    isBusy = true;
    clearIdleTimer();
    targetBtn.classList.remove('is-waiting-recipient');

    const wandPos = getWandTipPosition();
    const targetPos = getElementCenter(targetBtn);

    if (currentScene.carryId) {
      let startPos = wandPos;
      if (!carriedSpriteId) {
        const giftBtn = els.objectsLayer.querySelector(`[data-sprite-id="${currentScene.carryId}"]`);
        if (giftBtn) {
          startPos = getElementCenter(giftBtn);
          giftBtn.classList.add('is-picked-up');
        }
      } else {
        els.carriedSlot.innerHTML = '';
      }
      glideGiftToTarget(currentScene.carryId, startPos, targetPos);
    }

    // Beat 1: Willow casts curved violet-gold wand beam
    els.witchActor.classList.remove('is-casting');
    void els.witchActor.offsetWidth;
    els.witchActor.classList.add('is-casting');
    audio.playSpell(currentScene.tier);

    // Beat 2: Exact beam-arrival callback triggers physical world transformation!
    magic.castSpell(currentScene.tier, wandPos.x, wandPos.y, targetPos.x, targetPos.y, () => {
      applyWorldReaction(targetBtn, targetPos, currentScene.worldEffect);
      magic.celebratePipAt(targetPos.x, targetPos.y);
    }, chargeBoost);

    // Record keepsake charm
    if (currentScene.rewardSpriteId && !state.satchel.includes(currentScene.rewardSpriteId)) {
      state.satchel.push(currentScene.rewardSpriteId);
    }
    if (currentScene.rewardSpriteId && !state.keepsakes.includes(currentScene.rewardSpriteId)) {
      state.keepsakes.push(currentScene.rewardSpriteId);
    }
    saveState();

    const celebrationMs = currentScene.tier >= 5 ? 2900 : (1600 + currentScene.tier * 220);

    setTimeout(() => {
      els.witchActor.classList.remove('is-casting');
      renderHud();

      if (state.stopIndex >= 4) {
        triggerFinaleCelebration();
      } else {
        showNextPathChoices();
      }
    }, celebrationMs);
  }

  /* ========================================================================
     Branching Trail Map & Wooden Signpost Plaques (Option A)
     ======================================================================== */

  function getNextChoices() {
    if (state.mode === 'story') {
      return window.ForestData.getStoryNextChoices(state.stopIndex, state.visited);
    }
    if (state.stopIndex === 3) return ['cauldron'];
    const pool = ['gate', 'glade', 'hollow', 'bridge', 'owl-tree'].filter(
      (id) => !state.visited.includes(id)
    );
    return pool.slice(0, 2);
  }

  function renderTrailMapStrip(nextChoices) {
    els.trailMapStrip.innerHTML = '';
    const nodes = state.visited.slice();
    const previewId = nextChoices[0];

    nodes.forEach((cid, idx) => {
      const c = window.ForestData.CLEARINGS[cid];
      if (!c) return;
      const dot = document.createElement('span');
      dot.className = 'map-node is-visited';
      dot.title = c.shortLabel;
      dot.innerHTML = MOTIF_SVGS[c.motif] || MOTIF_SVGS.gate;
      els.trailMapStrip.appendChild(dot);

      if (idx < nodes.length - 1 || previewId) {
        const line = document.createElement('span');
        line.className = 'map-dot-line';
        els.trailMapStrip.appendChild(line);
      }
    });

    if (previewId) {
      const nextNode = document.createElement('span');
      nextNode.className = 'map-node is-next';
      nextNode.innerHTML = nextChoices.length > 1 ? '?' : (MOTIF_SVGS[window.ForestData.CLEARINGS[previewId].motif] || MOTIF_SVGS.cauldron);
      els.trailMapStrip.appendChild(nextNode);
    }
  }

  function showNextPathChoices() {
    const choices = getNextChoices();
    renderTrailMapStrip(choices);

    els.forkChoices.innerHTML = '';
    choices.forEach((clearingId) => {
      const clearing = window.ForestData.CLEARINGS[clearingId];

      // Option A Plaque: tappable words chime, destination medallion walks!
      const plaque = document.createElement('div');
      plaque.className = 'signpost-plaque';
      plaque.dataset.clearingId = clearingId;

      const ribbon = document.createElement('div');
      ribbon.className = 'signpost-ribbon';

      const wordRow = document.createElement('div');
      wordRow.className = 'signpost-words';
      renderWordChips(wordRow, clearing.shortLabel);

      const sub = document.createElement('span');
      sub.className = 'signpost-sub';
      sub.textContent = clearing.pathHint;

      ribbon.appendChild(wordRow);
      ribbon.appendChild(sub);

      const goBtn = document.createElement('button');
      goBtn.type = 'button';
      goBtn.className = 'signpost-go-btn';
      goBtn.setAttribute('aria-label', `Walk to ${clearing.shortLabel}`);
      goBtn.innerHTML = `${MOTIF_SVGS[clearing.motif] || MOTIF_SVGS.gate}<span class="signpost-go-label">Walk</span>`;
      goBtn.addEventListener('click', () => walkToNextClearing(clearingId));

      plaque.appendChild(ribbon);
      plaque.appendChild(goBtn);
      els.forkChoices.appendChild(plaque);
    });

    els.spellbookWrap.classList.add('is-dimmed');
    els.forkOverlay.classList.remove('hidden');
    audio.playForkOpen();
    isBusy = false;
  }

  function walkToNextClearing(nextClearingId) {
    if (isBusy) return;
    isBusy = true;
    clearIdleTimer();

    els.forkOverlay.classList.add('hidden');
    els.objectsLayer.style.opacity = '0';
    els.objectsLayer.style.transition = 'opacity 0.42s ease';
    els.worldFxLayer.innerHTML = '';
    els.secretLayer.innerHTML = '';

    // Foreground ferns sweep + Pip scouts ahead!
    els.stage.classList.add('is-traveling');
    magic.scoutPipAhead();

    els.witchActor.classList.add('is-walking');
    els.witchActor.style.left = '88%';

    let stepAlt = false;
    clearInterval(walkInterval);
    walkInterval = setInterval(() => {
      stepAlt = !stepAlt;
      audio.playStep(stepAlt);
      const rect = els.witchActor.getBoundingClientRect();
      const stageRect = els.magicCanvas.getBoundingClientRect();
      magic.spawnFootSparkle(
        rect.left - stageRect.left + rect.width * 0.35,
        rect.bottom - stageRect.top - 16
      );
    }, 220);

    setTimeout(() => {
      state.stopIndex += 1;
      state.currentClearingId = nextClearingId;
      if (!state.visited.includes(nextClearingId)) {
        state.visited.push(nextClearingId);
      }
      saveState();

      els.witchActor.style.transition = 'none';
      els.witchActor.style.left = '-10%';
      void els.witchActor.offsetWidth;

      const nextScene = buildSceneForCurrentState();
      els.objectsLayer.style.opacity = '1';
      renderScene(nextScene, false);

      els.witchActor.style.transition = 'left 0.95s cubic-bezier(0.22, 1, 0.36, 1), top 0.6s ease';
      els.witchActor.style.left = `${nextScene.clearing.witchPos.x}%`;

      setTimeout(() => {
        clearInterval(walkInterval);
        els.witchActor.classList.remove('is-walking');
        els.witchActor.style.transition = '';
        els.stage.classList.remove('is-traveling');
        isBusy = false;
        anchorPipToWillow();
        resetIdleTimer();
      }, 980);
    }, 1100);
  }

  /* ========================================================================
     Grand Friendship Spell Finale
     ======================================================================== */

  function triggerFinaleCelebration() {
    if (state.mode === 'story') {
      state.storyCompleted = true;
    } else {
      state.remixCompletedCount += 1;
    }
    saveState();

    const friends = [
      { id: 'sleepy-bear', x: 28, y: 74, size: 122, delay: '0s' },
      { id: 'shy-fox',     x: 72, y: 74, size: 114, delay: '0.35s' },
      { id: 'green-frog',  x: 38, y: 78, size: 84,  delay: '0.7s' },
      { id: 'barn-owl',    x: 64, y: 61, size: 104, delay: '0.2s' }
    ];

    els.friendsLayer.innerHTML = '';
    friends.forEach((f, idx) => {
      const sp = window.ForestData.SPRITES[f.id];
      const wrap = document.createElement('div');
      wrap.className = 'finale-friend';
      wrap.style.left = `${f.x}%`;
      wrap.style.top = `${f.y}%`;
      wrap.style.setProperty('--friend-size', `${getResponsiveSize(f.size, 1)}px`);
      wrap.style.setProperty('--hop-delay', f.delay);

      const img = document.createElement('img');
      img.src = sp.src;
      img.alt = sp.label;
      img.draggable = false;
      wrap.appendChild(img);
      els.friendsLayer.appendChild(wrap);

      setTimeout(() => wrap.classList.add('is-visible'), 120 + idx * 180);
    });

    els.finaleStats.textContent = `Keepsakes: ${state.satchel.length}  ·  Secrets: ${Math.min(5, state.secretsFound.length)}/5`;

    els.finaleSatchel.innerHTML = '';
    state.satchel.forEach((spriteId) => {
      const sp = window.ForestData.SPRITES[spriteId];
      if (!sp) return;
      const div = document.createElement('div');
      div.className = 'finale-item';
      const img = document.createElement('img');
      img.src = sp.src;
      img.alt = sp.label;
      img.draggable = false;
      div.appendChild(img);
      els.finaleSatchel.appendChild(div);
    });

    els.finaleMessage.textContent =
      state.mode === 'remix'
        ? 'What a wonderful reader you are! The forest friends loved your brand-new magic quest.'
        : 'The whole enchanted forest is glowing with warm purple starlight, and you unlocked New Forest Quests!';

    setTimeout(() => {
      els.spellbookWrap.classList.add('is-dimmed');
      els.finaleScreen.classList.remove('hidden');
      isBusy = false;
    }, 1850);
  }

  /* ========================================================================
     Quest Lifecycle & Controls
     ======================================================================== */

  function startNewQuest(mode) {
    audio.unlock();
    audio.setMuted(state.muted);
    if (!state.muted) audio.startMusic();

    const startClearingId = mode === 'remix'
      ? window.ForestData.generateRemixQuest().startClearingId
      : 'gate';

    state.mode = mode;
    state.stopIndex = 0;
    state.currentClearingId = startClearingId;
    state.visited = [startClearingId];
    state.satchel = [];
    state.started = true;
    saveState();

    els.titleScreen.classList.add('hidden');
    els.finaleScreen.classList.add('hidden');
    isBusy = false;

    const scene = buildSceneForCurrentState();
    renderScene(scene, true);
  }

  function continueSavedQuest() {
    audio.unlock();
    audio.setMuted(state.muted);
    if (!state.muted) audio.startMusic();

    state.started = true;
    saveState();

    els.titleScreen.classList.add('hidden');
    els.finaleScreen.classList.add('hidden');
    isBusy = false;

    const scene = buildSceneForCurrentState();
    renderScene(scene, true);
  }

  function setupTitleScreen() {
    setBackdrop(window.ForestData.CLEARINGS.gate.bg, false);
    els.stage.dataset.time = 'morning';
    audio.setMuted(state.muted);
    renderHud();

    const hasProgress = state.started && state.stopIndex > 0 && state.stopIndex < 5;
    els.btnStart.classList.toggle('hidden', hasProgress);
    els.btnContinue.classList.toggle('hidden', !hasProgress);
    els.btnNewFromTitle.classList.toggle('hidden', !hasProgress);
    els.btnRemixFromTitle.classList.toggle('hidden', !state.storyCompleted);
  }

  els.btnStart.addEventListener('click', () => startNewQuest('story'));
  els.btnContinue.addEventListener('click', () => continueSavedQuest());
  els.btnNewFromTitle.addEventListener('click', () => startNewQuest('story'));
  els.btnRemixFromTitle.addEventListener('click', () => startNewQuest('remix'));
  els.btnPlayRemix.addEventListener('click', () => startNewQuest('remix'));
  els.btnReplayStory.addEventListener('click', () => startNewQuest('story'));

  els.witchActor.addEventListener('click', triggerLanternPulse);
  els.btnPulse.addEventListener('click', triggerLanternPulse);

  els.btnMusic.addEventListener('click', () => {
    state.muted = audio.toggleMute();
    saveState();
    renderHud();
  });

  /* Parent-safe hold-to-reset button (1.1s hold prevents accidental kid taps) */
  let resetHoldTimer = null;
  let resetTriggered = false;

  const startHold = () => {
    resetTriggered = false;
    clearTimeout(resetHoldTimer);
    resetHoldTimer = setTimeout(() => {
      resetTriggered = true;
      showToast('Restarting quest...');
      startNewQuest('story');
    }, 1100);
  };

  const endHold = () => {
    clearTimeout(resetHoldTimer);
    if (!resetTriggered) {
      showToast('Hold ↺ for 1 second to restart');
    }
  };

  els.btnReset.addEventListener('pointerdown', startHold);
  els.btnReset.addEventListener('pointerup', endHold);
  els.btnReset.addEventListener('pointerleave', () => clearTimeout(resetHoldTimer));
  els.btnReset.addEventListener('pointercancel', () => clearTimeout(resetHoldTimer));

  window.addEventListener('resize', () => {
    if (!currentScene) return;
    currentScene.objects.forEach((item) => {
      const btn = els.objectsLayer.querySelector(`[data-sprite-id="${item.sprite.id}"]`);
      if (btn) {
        const pxSize = getResponsiveSize(item.sprite.size, item.anchor.scale);
        btn.style.setProperty('--obj-size', `${pxSize}px`);
      }
    });
    anchorPipToWillow();
  });

  /* Register PWA Service Worker for offline iPad support */
  if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  /* Preload backdrops for instant walking crossfades */
  Object.values(window.ForestData.CLEARINGS).forEach((c) => {
    const img = new Image();
    img.src = c.bg;
  });

  setupTitleScreen();
})();
