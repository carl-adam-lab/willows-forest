/* ==========================================================================
   Willow's Enchanted Forest — Clearings, Sprite Catalog, Branching Story,
   Bystander Micro-Reactions, Hidden Secrets & Remix Mode (v2.5)
   ========================================================================== */

(function () {
  const SPRITES = {
    'wooden-gate':     { id: 'wooden-gate',     src: 'assets/sprites/wooden-gate.png',     label: 'little wooden gate',       size: 178, idle: 'none',    role: 'landmark', reaction: 'gate-creak', sfx: 'chime',   bystanderFx: 'leaves' },
    'red-mailbox':     { id: 'red-mailbox',     src: 'assets/sprites/red-mailbox.png',     label: 'red fairy mailbox',        size: 128, idle: 'none',    role: 'object',   reaction: 'letter',     sfx: 'chime',   bystanderFx: 'letter' },
    'stone-lantern':   { id: 'stone-lantern',   src: 'assets/sprites/stone-lantern.png',   label: 'mossy stone lantern',      size: 134, idle: 'glow',    role: 'object',   reaction: 'lantern',    sfx: 'lantern', bystanderFx: 'fireflies' },
    'watering-can':    { id: 'watering-can',    src: 'assets/sprites/watering-can.png',    label: 'copper watering can',      size: 118, idle: 'none',    role: 'object',   reaction: 'sprinkle',   sfx: 'water',   bystanderFx: 'droplets' },
    'blue-mushroom':   { id: 'blue-mushroom',   src: 'assets/sprites/blue-mushroom.png',   label: 'glowing blue mushroom',    size: 120, idle: 'glow',    role: 'gift',     reaction: 'spores',     sfx: 'leaves',  bystanderFx: 'spores' },
    'red-toadstool':   { id: 'red-toadstool',   src: 'assets/sprites/red-toadstool.png',   label: 'spotted red toadstool',    size: 120, idle: 'none',    role: 'object',   reaction: 'spores',     sfx: 'leaves',  bystanderFx: 'spores' },
    'green-frog':      { id: 'green-frog',      src: 'assets/sprites/green-frog.png',      label: 'happy green frog',         size: 114, idle: 'breathe', role: 'creature', reaction: 'hop',        sfx: 'hop',     bystanderFx: 'water-ring' },
    'acorn-basket':    { id: 'acorn-basket',    src: 'assets/sprites/acorn-basket.png',    label: 'little basket of acorns',  size: 122, idle: 'none',    role: 'gift',     reaction: 'hop',        sfx: 'leaves',  bystanderFx: 'leaves' },
    'sleepy-bear':     { id: 'sleepy-bear',     src: 'assets/sprites/sleepy-bear.png',     label: 'sleepy brown bear',        size: 158, idle: 'breathe', role: 'creature', reaction: 'sleepy',     sfx: 'sleepy',  bystanderFx: 'zzz' },
    'red-apple':       { id: 'red-apple',       src: 'assets/sprites/red-apple.png',       label: 'shiny red apple',          size: 96,  idle: 'none',    role: 'gift',     reaction: 'hop',        sfx: 'chime',   bystanderFx: 'leaves' },
    'shy-fox':         { id: 'shy-fox',         src: 'assets/sprites/shy-fox.png',         label: 'little orange fox',        size: 142, idle: 'breathe', role: 'creature', reaction: 'hop',        sfx: 'leaves',  bystanderFx: 'leaves' },
    'honey-jar':       { id: 'honey-jar',       src: 'assets/sprites/honey-jar.png',       label: 'sweet jar of honey',       size: 106, idle: 'none',    role: 'gift',     reaction: 'lantern',    sfx: 'chime',   bystanderFx: 'hearts' },
    'golden-key':      { id: 'golden-key',      src: 'assets/sprites/golden-key.png',      label: 'shining golden key',       size: 108, idle: 'glow',    role: 'gift',     reaction: 'lantern',    sfx: 'lantern', bystanderFx: 'fireflies' },
    'barn-owl':        { id: 'barn-owl',        src: 'assets/sprites/barn-owl.png',        label: 'friendly barn owl',        size: 132, idle: 'breathe', role: 'creature', reaction: 'blink',      sfx: 'hoot',    bystanderFx: 'leaves' },
    'witch-cauldron':  { id: 'witch-cauldron',  src: 'assets/sprites/witch-cauldron.png',  label: 'bubbling purple cauldron', size: 170, idle: 'glow',    role: 'landmark', reaction: 'spores',     sfx: 'lantern', bystanderFx: 'spores' },
    'firefly-lantern': { id: 'firefly-lantern', src: 'assets/sprites/firefly-lantern.png', label: 'glowing firefly lantern',  size: 122, idle: 'glow',    role: 'gift',     reaction: 'lantern',    sfx: 'lantern', bystanderFx: 'fireflies' },
    'wooden-boat':     { id: 'wooden-boat',     src: 'assets/sprites/wooden-boat.png',     label: 'tiny wooden boat',         size: 132, idle: 'float',   role: 'object',   reaction: 'boat-bob',   sfx: 'water',   bystanderFx: 'water-ring' },
    'blue-butterfly':  { id: 'blue-butterfly',  src: 'assets/sprites/blue-butterfly.png',  label: 'sparkly blue butterfly',   size: 114, idle: 'float',   role: 'creature', reaction: 'flutter',    sfx: 'flutter', bystanderFx: 'fireflies', airborne: true },
    'star-flower':     { id: 'star-flower',     src: 'assets/sprites/star-flower.png',     label: 'purple star flower',       size: 118, idle: 'glow',    role: 'gift',     reaction: 'spores',     sfx: 'chime',   bystanderFx: 'spores' },
    'spellbook':       { id: 'spellbook',       src: 'assets/sprites/spellbook.png',       label: 'magic purple spellbook',   size: 122, idle: 'glow',    role: 'object',   reaction: 'letter',     sfx: 'lantern', bystanderFx: 'fireflies' }
  };

  /* 6 painted watercolor clearings tuned for iPad landscape (4:3 cover crop, y <= 74% clear of spellbook) */
  const CLEARINGS = {
    gate: {
      id: 'gate',
      name: 'Whispering Woods Gate',
      shortLabel: 'Woods Gate',
      pathLabel: 'Woods Gate',
      pathHint: 'Mossy path',
      motif: 'gate',
      bg: 'assets/bg/bg-gate.jpg',
      ambient: 'pollen',
      witchPos: { x: 14, y: 72 },
      secret: { id: 'secret-gate', x: 35, y: 36, label: 'Sunbeam Sparkle' },
      anchors: [
        { x: 61, y: 63, scale: 1.05, placeHint: 'on the stepping stones' },
        { x: 40, y: 68, scale: 0.96, placeHint: 'beside the forest path' },
        { x: 80, y: 67, scale: 0.96, placeHint: 'near the mossy oak' },
        { x: 31, y: 73, scale: 0.88, placeHint: 'in the soft grass' }
      ]
    },
    glade: {
      id: 'glade',
      name: 'Mushroom Glade',
      shortLabel: 'Mushroom Glade',
      pathLabel: 'Mushroom Glade',
      pathHint: 'Left trail',
      motif: 'mushrooms',
      bg: 'assets/bg/bg-glade.jpg',
      ambient: 'dappled',
      witchPos: { x: 13, y: 73 },
      secret: { id: 'secret-glade', x: 54, y: 42, label: 'Sunlit Canopy Glint' },
      anchors: [
        { x: 31, y: 71, scale: 0.94, placeHint: 'by the flat stump' },
        { x: 68, y: 62, scale: 0.92, placeHint: 'on the mossy mound' },
        { x: 49, y: 72, scale: 0.94, placeHint: 'in the sunny glade' },
        { x: 78, y: 74, scale: 0.92, placeHint: 'beside the mossy stone' }
      ]
    },
    hollow: {
      id: 'hollow',
      name: 'Sleepy Oak Hollow',
      shortLabel: 'Sleepy Hollow',
      pathLabel: 'Sleepy Hollow',
      pathHint: 'Oak trail',
      motif: 'oak',
      bg: 'assets/bg/bg-hollow.jpg',
      ambient: 'golden',
      witchPos: { x: 13, y: 73 },
      secret: { id: 'secret-hollow', x: 49, y: 31, label: 'Oak Canopy Twinkle' },
      anchors: [
        { x: 60, y: 67, scale: 1.04, placeHint: 'under the oak roots' },
        { x: 34, y: 72, scale: 0.92, placeHint: 'in the clover grass' },
        { x: 78, y: 70, scale: 0.94, placeHint: 'beside the mossy oak' },
        { x: 86, y: 74, scale: 0.88, placeHint: 'by the autumn leaves' }
      ]
    },
    bridge: {
      id: 'bridge',
      name: 'Whispering Brook Bridge',
      shortLabel: 'Brook Bridge',
      pathLabel: 'Brook Bridge',
      pathHint: 'Brook path',
      motif: 'brook',
      bg: 'assets/bg/bg-bridge.jpg',
      ambient: 'brook',
      witchPos: { x: 14, y: 70 },
      secret: { id: 'secret-bridge', x: 68, y: 39, label: 'Bridge Arch Sparkle' },
      anchors: [
        { x: 37, y: 73, scale: 0.92, placeHint: 'by the lily pads' },
        { x: 58, y: 73, scale: 0.96, placeHint: 'on the sparkling brook', waterSpot: true },
        { x: 83, y: 71, scale: 0.92, placeHint: 'on the sunny bank' },
        { x: 80, y: 46, scale: 0.90, placeHint: 'by the stone bridge' }
      ],
      remixLandFallback: { x: 52, y: 47, scale: 0.88, placeHint: 'on the stone bridge' }
    },
    'owl-tree': {
      id: 'owl-tree',
      name: 'Old Owl Treehouse',
      shortLabel: 'Owl Treehouse',
      pathLabel: 'Owl Treehouse',
      pathHint: 'Canopy trail',
      motif: 'owl',
      bg: 'assets/bg/bg-owl-tree.jpg',
      ambient: 'golden',
      witchPos: { x: 13, y: 73 },
      secret: { id: 'secret-owl', x: 39, y: 34, label: 'Golden Bough Star' },
      anchors: [
        { x: 61, y: 39, scale: 0.86, placeHint: 'on the wooden balcony' },
        { x: 34, y: 70, scale: 0.94, placeHint: 'by the tree roots' },
        { x: 76, y: 71, scale: 0.94, placeHint: 'in the green clover' },
        { x: 53, y: 73, scale: 0.94, placeHint: 'in the mossy clearing' }
      ]
    },
    cauldron: {
      id: 'cauldron',
      name: 'Starlight Stone Circle',
      shortLabel: 'Starlight Circle',
      pathLabel: 'Starlight Circle',
      pathHint: 'Final spell',
      motif: 'cauldron',
      bg: 'assets/bg/bg-cauldron.jpg',
      ambient: 'fireflies',
      witchPos: { x: 14, y: 72 },
      secret: { id: 'secret-cauldron', x: 50, y: 18, label: 'Wishing Star' },
      anchors: [
        { x: 50, y: 71, scale: 1.08, placeHint: 'inside the stone ring' },
        { x: 31, y: 70, scale: 0.90, placeHint: 'by the left moon stones' },
        { x: 70, y: 71, scale: 0.90, placeHint: 'by the right moon stones' },
        { x: 85, y: 67, scale: 0.88, placeHint: 'near the twilight ferns' }
      ]
    }
  };

  /* Handcrafted Story Mode scenes with physical world reactions & 2-step mini-quests */
  const STORY_SCENES = {
    gate: {
      clearingId: 'gate',
      objects: [
        { spriteId: 'wooden-gate', anchorIndex: 0 },
        { spriteId: 'red-mailbox', anchorIndex: 1 },
        { spriteId: 'stone-lantern', anchorIndex: 2 },
        { spriteId: 'watering-can', anchorIndex: 3 }
      ],
      variants: {
        default: {
          prompt: 'Open the little wooden gate',
          targetId: 'wooden-gate',
          rewardSpriteId: 'star-flower',
          worldEffect: 'gate-open'
        }
      }
    },
    glade: {
      clearingId: 'glade',
      objects: [
        { spriteId: 'blue-mushroom', anchorIndex: 0 },
        { spriteId: 'red-toadstool', anchorIndex: 1 },
        { spriteId: 'green-frog', anchorIndex: 2 },
        { spriteId: 'acorn-basket', anchorIndex: 3 }
      ],
      variants: {
        early: {
          prompt: 'Pick the glowing blue mushroom',
          targetId: 'blue-mushroom',
          rewardSpriteId: 'blue-mushroom',
          worldEffect: 'bloom'
        },
        late: {
          prompt: 'Give the acorn basket to the green frog',
          carryId: 'acorn-basket',
          carryFollowup: 'Now give the acorns to the green frog!',
          targetId: 'green-frog',
          rewardSpriteId: 'acorn-basket',
          worldEffect: 'creature-joy'
        }
      }
    },
    hollow: {
      clearingId: 'hollow',
      objects: [
        { spriteId: 'sleepy-bear', anchorIndex: 0 },
        { spriteId: 'red-apple', anchorIndex: 1 },
        { spriteId: 'shy-fox', anchorIndex: 2 },
        { spriteId: 'honey-jar', anchorIndex: 3 }
      ],
      variants: {
        early: {
          prompt: 'Give the red apple to the sleepy bear',
          carryId: 'red-apple',
          carryFollowup: 'Now give the red apple to the sleepy bear!',
          targetId: 'sleepy-bear',
          rewardSpriteId: 'red-apple',
          worldEffect: 'creature-joy'
        },
        late: {
          prompt: 'Give the honey jar to the sleepy bear',
          carryId: 'honey-jar',
          carryFollowup: 'Now give the honey jar to the sleepy bear!',
          targetId: 'sleepy-bear',
          rewardSpriteId: 'honey-jar',
          worldEffect: 'creature-joy'
        }
      }
    },
    bridge: {
      clearingId: 'bridge',
      objects: [
        { spriteId: 'golden-key', anchorIndex: 0 },
        { spriteId: 'wooden-boat', anchorIndex: 1 },
        { spriteId: 'green-frog', anchorIndex: 2 },
        { spriteId: 'blue-butterfly', anchorIndex: 3 }
      ],
      variants: {
        early: {
          prompt: 'Find the golden key by the lily pads',
          targetId: 'golden-key',
          rewardSpriteId: 'golden-key',
          worldEffect: 'bridge-moss'
        },
        late: {
          prompt: 'Send the wooden boat down the brook',
          targetId: 'wooden-boat',
          rewardSpriteId: 'wooden-boat',
          worldEffect: 'boat-sail'
        }
      }
    },
    'owl-tree': {
      clearingId: 'owl-tree',
      objects: [
        { spriteId: 'barn-owl', anchorIndex: 0 },
        { spriteId: 'firefly-lantern', anchorIndex: 1 },
        { spriteId: 'star-flower', anchorIndex: 2 },
        { spriteId: 'spellbook', anchorIndex: 3 }
      ],
      variants: {
        early: {
          prompt: 'Light the firefly lantern for the barn owl',
          carryId: 'firefly-lantern',
          carryFollowup: 'Now bring the glowing lantern to the barn owl!',
          targetId: 'barn-owl',
          rewardSpriteId: 'firefly-lantern',
          worldEffect: 'lantern-bloom'
        },
        late: {
          prompt: 'Wake the purple spellbook by the tree',
          targetId: 'spellbook',
          rewardSpriteId: 'spellbook',
          worldEffect: 'bloom'
        }
      }
    },
    cauldron: {
      clearingId: 'cauldron',
      objects: [
        { spriteId: 'witch-cauldron', anchorIndex: 0 },
        { spriteId: 'firefly-lantern', anchorIndex: 1 },
        { spriteId: 'star-flower', anchorIndex: 2 },
        { spriteId: 'spellbook', anchorIndex: 3 }
      ],
      variants: {
        default: {
          prompt: 'Cast the friendship spell in the purple cauldron',
          targetId: 'witch-cauldron',
          rewardSpriteId: 'witch-cauldron',
          worldEffect: 'cauldron-finale',
          brewMode: true
        }
      }
    }
  };

  function inferWorldEffect(spriteId, clearingId) {
    if (spriteId === 'wooden-gate') return 'gate-open';
    if (spriteId === 'wooden-boat') return 'boat-sail';
    if (spriteId === 'firefly-lantern' || spriteId === 'stone-lantern') return 'lantern-bloom';
    if (spriteId === 'witch-cauldron') return 'cauldron-finale';
    if (clearingId === 'bridge' && spriteId === 'golden-key') return 'bridge-moss';
    const sp = SPRITES[spriteId];
    if (sp && sp.role === 'creature') return 'creature-joy';
    return 'bloom';
  }

  function getStoryScene(clearingId, stopIndex) {
    const def = STORY_SCENES[clearingId];
    const clearing = CLEARINGS[clearingId];
    const variant =
      def.variants.default ||
      (stopIndex >= 3 ? def.variants.late : def.variants.early);

    return {
      clearingId,
      clearing,
      tier: stopIndex + 1,
      prompt: variant.prompt,
      carryId: variant.carryId || null,
      carryFollowup: variant.carryFollowup || null,
      targetId: variant.targetId,
      rewardSpriteId: variant.rewardSpriteId,
      worldEffect: variant.worldEffect || inferWorldEffect(variant.targetId, clearingId),
      brewMode: Boolean(variant.brewMode),
      objects: def.objects.map((o) => ({
        sprite: SPRITES[o.spriteId],
        anchor: clearing.anchors[o.anchorIndex]
      }))
    };
  }

  function getStoryNextChoices(stopIndex, visited) {
    if (stopIndex === 0) return ['glade', 'hollow'];
    if (stopIndex === 1) return ['bridge', 'owl-tree'];
    if (stopIndex === 2) {
      const midPool = ['glade', 'hollow', 'bridge', 'owl-tree'];
      const remaining = midPool.filter((id) => !visited.includes(id));
      return remaining.length >= 2 ? remaining.slice(0, 2) : ['cauldron'];
    }
    if (stopIndex === 3) return ['cauldron'];
    return [];
  }

  /* ========================================================================
     Semi-Procedural "New Forest Quest" Remix Mode
     ======================================================================== */

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function pickSafeAnchor(clearing, anchor, spriteId) {
    const waterFriendly = spriteId === 'wooden-boat' || spriteId === 'green-frog' || spriteId === 'blue-butterfly';
    if (anchor.waterSpot && !waterFriendly && clearing.remixLandFallback) {
      return clearing.remixLandFallback;
    }
    return anchor;
  }

  function buildRemixScene(clearingId, stopIndex) {
    const clearing = CLEARINGS[clearingId];
    const tier = stopIndex + 1;

    if (stopIndex === 4) {
      const decoys = shuffle([
        'firefly-lantern', 'star-flower', 'spellbook', 'blue-mushroom', 'golden-key', 'honey-jar'
      ]).slice(0, 3);
      const objs = [
        { sprite: SPRITES['witch-cauldron'], anchor: clearing.anchors[0] },
        { sprite: SPRITES[decoys[0]], anchor: clearing.anchors[1] },
        { sprite: SPRITES[decoys[1]], anchor: clearing.anchors[2] },
        { sprite: SPRITES[decoys[2]], anchor: clearing.anchors[3] }
      ];
      const finalePrompts = [
        'Cast the friendship spell in the purple cauldron',
        'Brew a warm starlight potion in the cauldron',
        'Tap the bubbling cauldron to cast the spell'
      ];
      return {
        clearingId,
        clearing,
        tier: 5,
        prompt: finalePrompts[Math.floor(Math.random() * finalePrompts.length)],
        carryId: null,
        carryFollowup: null,
        targetId: 'witch-cauldron',
        rewardSpriteId: 'witch-cauldron',
        worldEffect: 'cauldron-finale',
        brewMode: true,
        objects: objs
      };
    }

    const creaturePool = shuffle(['sleepy-bear', 'shy-fox', 'green-frog', 'barn-owl', 'blue-butterfly']);
    const giftPool = shuffle(['red-apple', 'blue-mushroom', 'honey-jar', 'golden-key', 'acorn-basket', 'star-flower', 'firefly-lantern']);
    const propPool = shuffle(['red-mailbox', 'stone-lantern', 'watering-can', 'red-toadstool', 'wooden-boat', 'spellbook', 'wooden-gate']);

    const useGivePrompt = (stopIndex === 1 || stopIndex === 3) && Math.random() < 0.72;

    if (useGivePrompt) {
      const creatureId = creaturePool.find((id) => id !== 'blue-butterfly');
      const giftId = giftPool[0];
      const others = shuffle([...giftPool.slice(1), ...propPool]).slice(0, 2);
      const pickedIds = [creatureId, giftId, others[0], others[1]];
      const anchorOrder = shuffle([0, 1, 2, 3]);
      const objects = pickedIds.map((id, i) => ({
        sprite: SPRITES[id],
        anchor: pickSafeAnchor(clearing, clearing.anchors[anchorOrder[i]], id)
      }));

      const giftLabel = SPRITES[giftId].label;
      const creatureLabel = SPRITES[creatureId].label;
      const templates = [
        `Give the ${giftLabel} to the ${creatureLabel}`,
        `Bring the ${giftLabel} to the ${creatureLabel}`,
        `Share the ${giftLabel} with the ${creatureLabel}`
      ];
      return {
        clearingId,
        clearing,
        tier,
        prompt: templates[Math.floor(Math.random() * templates.length)],
        carryId: giftId,
        carryFollowup: `Now give the ${giftLabel} to the ${creatureLabel}!`,
        targetId: creatureId,
        rewardSpriteId: giftId,
        worldEffect: giftId === 'firefly-lantern' ? 'lantern-bloom' : 'creature-joy',
        brewMode: false,
        objects
      };
    }

    const allChoices = shuffle([
      ...creaturePool.slice(0, 2),
      ...giftPool.slice(0, 2),
      ...propPool.slice(0, 2)
    ]);
    const pickedIds = allChoices.slice(0, 4);
    const objects = pickedIds.map((id, idx) => ({
      sprite: SPRITES[id],
      anchor: pickSafeAnchor(clearing, clearing.anchors[idx], id)
    }));

    const targetObj = objects[Math.floor(Math.random() * objects.length)];
    const sp = targetObj.sprite;
    const placeHint = targetObj.anchor.placeHint;

    let prompt;
    if (tier === 1) {
      prompt = sp.role === 'creature' ? `Tap the ${sp.label}` : `Find the ${sp.label}`;
    } else if (tier === 2) {
      prompt = sp.role === 'creature' ? `Wave to the ${sp.label}` : `Pick up the ${sp.label}`;
    } else if (tier === 3) {
      prompt = sp.role === 'creature'
        ? `Say hello to the ${sp.label} ${placeHint}`
        : `Find the ${sp.label} ${placeHint}`;
    } else {
      prompt = sp.role === 'creature'
        ? `Wake up the ${sp.label} ${placeHint}`
        : `Find the ${sp.label} ${placeHint}`;
    }

    return {
      clearingId,
      clearing,
      tier,
      prompt,
      carryId: null,
      carryFollowup: null,
      targetId: sp.id,
      rewardSpriteId: sp.id,
      worldEffect: inferWorldEffect(sp.id, clearingId),
      brewMode: false,
      objects
    };
  }

  function generateRemixQuest() {
    const startPool = shuffle(['gate', 'glade', 'hollow', 'bridge', 'owl-tree']);
    const sceneMap = {};
    startPool.forEach((id, idx) => {
      sceneMap[id] = buildRemixScene(id, Math.min(idx, 3));
    });
    sceneMap.cauldron = buildRemixScene('cauldron', 4);
    return {
      startClearingId: startPool[0],
      sceneMap
    };
  }

  window.ForestData = {
    SPRITES,
    CLEARINGS,
    getStoryScene,
    getStoryNextChoices,
    buildRemixScene,
    generateRemixQuest
  };
})();
