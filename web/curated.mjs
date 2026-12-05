// Curated 51-point WoW Forever builds for Healing, Leveling, and PvP (all reaching row 7).
// Each spec lists [treeIndex, talentName, rank]; validated against current data/*.json at build time.
import * as E from '../public/engine.js';

const SPECS = {
  priest: [
    {
      label: 'Holy Хийлър (Prayer of Mending)', kind: 'pve',
      note: 'Основен рейд и дънжън хийлър билд с Prayer of Mending (7-ми ред), Spiritual Healing и Meditation за мана.',
      pts: [
        [0, 'Power in Light', 5], [0, 'Twin Disciplines', 5], [0, 'Mental Strength', 5], [0, 'Inner Focus', 1], [0, 'Meditation', 3],
        [1, 'Improved Renew', 3], [1, 'Holy Specialization', 5], [1, 'Divine Fury', 5], [1, 'Inspiration', 3], [1, 'Holy Reach', 2],
        [1, 'Improved Healing', 3], [1, 'Holy Binding', 1], [1, 'Spirit of Redemption', 1], [1, 'Spiritual Guidance', 5],
        [1, 'Spiritual Healing', 3], [1, 'Prayer of Mending', 1]
      ]
    },
    {
      label: 'Discipline Хийлър (Power Infusion + Penance)', kind: 'pve',
      note: 'Щитове, Penance, Divine Aegis и Power Infusion (7-ми ред) за силна подкрепа на рейда и PvP оцеляване.',
      pts: [
        [0, 'Power in Light', 5], [0, 'Twin Disciplines', 5], [0, 'Silent Resolve', 3], [0, 'Mental Strength', 5],
        [0, 'Mental Agility', 3], [0, 'Inner Focus', 1], [0, 'Improved Power Word: Shield', 3], [0, 'Meditation', 3],
        [0, 'Soul Warding', 1], [0, 'Penance', 1], [0, 'Renewed Hope', 5], [0, 'Divine Aegis', 3], [0, 'Power Infusion', 1],
        [1, 'Improved Renew', 3], [1, 'Holy Specialization', 5], [1, 'Divine Fury', 4]
      ]
    },
    {
      label: 'Shadow Вдигане на нива (Wand + Shadowform)', kind: 'level',
      note: 'Най-бързият билд за вдигане на нива: Wand Specialization + Spirit Tap + Shadowform (7-ми ред). Може да лекува дънжъни до 50+.',
      pts: [
        [0, 'Wand Specialization', 2], [0, 'Power in Light', 3], [0, 'Twin Disciplines', 5], [0, 'Mental Strength', 3],
        [0, 'Meditation', 3],
        [2, 'Spirit Tap', 5], [2, 'Improved Shadow Word: Pain', 2], [2, 'Shadow Focus', 5], [2, 'Improved Mind Blast', 5],
        [2, 'Mind Flay', 1], [2, 'Shadow Weaving', 5], [2, 'Vampiric Embrace', 1], [2, 'Shadow Reach', 2],
        [2, 'Darkness', 5], [2, 'Shadowform', 1]
      ]
    },
    {
      label: 'Shadow PvP (Silence + Shadowform)', kind: 'pvp',
      note: 'PvP билд с Silence, Psychic Scream, Martyrdom и Shadowform (7-ми ред).',
      pts: [
        [0, 'Power in Light', 5], [0, 'Twin Disciplines', 5], [0, 'Martyrdom', 2], [0, 'Mental Strength', 3], [0, 'Improved Power Word: Shield', 3],
        [2, 'Blackout', 5], [2, 'Improved Shadow Word: Pain', 2], [2, 'Shadow Focus', 3], [2, 'Improved Psychic Scream', 2],
        [2, 'Improved Mind Blast', 5], [2, 'Mind Flay', 1], [2, 'Silence', 1], [2, 'Shadow Reach', 2], [2, 'Shadow Weaving', 5],
        [2, 'Vampiric Embrace', 1], [2, 'Darkness', 5], [2, 'Shadowform', 1]
      ]
    }
  ],
  druid: [
    {
      label: 'Restoration Хийлър (Wild Growth + Swiftmend)', kind: 'pve',
      note: 'Пълен рейд и дънжън хийлър билд с Swiftmend, Nature\'s Swiftness и Wild Growth (7-ми ред).',
      pts: [
        [0, 'Genesis', 5], [0, 'Moonglow', 3], [0, 'Nature\'s Majesty', 2], [0, 'Nature\'s Splendor', 1],
        [2, 'Nature\'s Focus', 5], [2, 'Heart of the Wild', 5], [2, 'Naturalist', 5], [2, 'Reflection', 3],
        [2, 'Gift of Nature', 5], [2, 'Bloom', 1], [2, 'Tranquil Spirit', 5], [2, 'Improved Rejuvenation', 3],
        [2, 'Swiftmend', 1], [2, 'Nature\'s Swiftness', 1], [2, 'Living Spirit', 3], [2, 'Improved Regrowth', 2], [2, 'Wild Growth', 1]
      ]
    },
    {
      label: 'Feral Котка (Вдигане на нива и DPS)', kind: 'level',
      note: 'Бързо вдигане на нива с Feral Swiftness, Leader of the Pack, Primal Bite (7-ми ред) и Heart of the Wild.',
      pts: [
        [1, 'Ferocity', 5], [1, 'Furor', 5], [1, 'Feral Swiftness', 2], [1, 'Brutal Impact', 2], [1, 'Shredding Attacks', 3],
        [1, 'Savage Fury', 2], [1, 'Feral Charge', 1], [1, 'Sharpened Claws', 2], [1, 'Predatory Strikes', 3],
        [1, 'Predatory Discipline', 1], [1, 'Blood Frenzy', 2], [1, 'Leader of the Pack', 1], [1, 'Rend and Tear', 5],
        [1, 'Primal Bite', 1], [1, 'Shifting Power', 1],
        [2, 'Nature\'s Focus', 5], [2, 'Heart of the Wild', 5], [2, 'Naturalist', 5]
      ]
    },
    {
      label: 'Balance PvP (Moonkin Form)', kind: 'pvp',
      note: 'PvP кастър с Moonkin Form (7-ми ред), Nature\'s Swiftness и Insect Swarm.',
      pts: [
        [0, 'Starlight Wrath', 5], [0, 'Genesis', 5], [0, 'Moonglow', 3], [0, 'Moon and Stars', 2], [0, 'Nature\'s Majesty', 2],
        [0, 'Nature\'s Reach', 2], [0, 'Nature\'s Splendor', 1], [0, 'Insect Swarm', 1], [0, 'Vengeance', 5],
        [0, 'Improved Starfire', 2], [0, 'Moonfury', 5], [0, 'Moonkin Form', 1],
        [2, 'Nature\'s Focus', 5], [2, 'Heart of the Wild', 5], [2, 'Naturalist', 5], [2, 'Reflection', 2]
      ]
    }
  ],
  paladin: [
    {
      label: 'Holy Хийлър (Light\'s Vigil + Illumination)', kind: 'pve',
      note: 'Класически рейд хийлър с Illumination, Divine Favor, Holy Shock и Light\'s Vigil (7-ми ред).',
      pts: [
        [0, 'Spiritual Focus', 5], [0, 'Divine Strength', 5], [0, 'Healing Light', 3], [0, 'Reverence', 2],
        [0, 'Divine Favor', 1], [0, 'Illumination', 5], [0, 'Holy Conduit', 2], [0, 'Infusion of Light', 2],
        [0, 'Oath of Light', 1], [0, 'Holy Shock', 1], [0, 'Boundless Light', 2], [0, 'Holy Power', 5], [0, 'Light\'s Vigil', 1],
        [1, 'Divine Intellect', 5], [1, 'Redoubt', 5], [1, 'Guardian\'s Favor', 2], [1, 'Sacred Duty', 2], [1, 'Improved Hammer of Justice', 2]
      ]
    },
    {
      label: 'Retribution Вдигане на нива / PvP (Unsealed Wrath)', kind: 'level',
      note: 'Удобен билд за куестове и PvP с Pursuit of Justice, Seal of Command и Unsealed Wrath (7-ми ред).',
      pts: [
        [0, 'Divine Strength', 5], [0, 'Spiritual Focus', 5], [0, 'Healing Light', 1],
        [1, 'Divine Intellect', 5], [1, 'Precision', 3],
        [2, 'Benediction', 5], [2, 'Improved Judgement', 2], [2, 'Conviction', 3], [2, 'Sanctified Judgement', 3],
        [2, 'Seal of Command', 1], [2, 'Pursuit of Justice', 2], [2, 'Sacred Arbiter', 1], [2, 'Two-Handed Weapon Specialization', 3],
        [2, 'Vengeance', 5], [2, 'Repentance', 1], [2, 'Crusader\'s Might', 5], [2, 'Unsealed Wrath', 1]
      ]
    }
  ],
  shaman: [
    {
      label: 'Restoration Хийлър (Riptide + Mana Tide)', kind: 'pve',
      note: 'Рейд и дънжън хийлър с Water Shield, Mana Tide Totem, Nature\'s Swiftness и Riptide (7-ми ред).',
      pts: [
        [1, 'Thundering Strikes', 5], [1, 'Ancestral Knowledge', 5],
        [2, 'Improved Healing Wave', 5], [2, 'Tidal Focus', 5], [2, 'Mindfulness', 3], [2, 'Natural Grace', 3],
        [2, 'Totemic Focus', 5], [2, 'Ancestral Healing', 3], [2, 'Healing Focus', 3], [2, 'Water Shield', 1],
        [2, 'Tidal Mastery', 5], [2, 'Mana Tide Totem', 1], [2, 'Healing Way', 3], [2, 'Nature\'s Swiftness', 1],
        [2, 'Purification', 2], [2, 'Riptide', 1]
      ]
    },
    {
      label: 'Elemental PvP (Lightning Mastery + Nature\'s Swiftness)', kind: 'pvp',
      note: 'Мощен PvP бърст с Elemental Mastery / Lightning Mastery (7-ми ред) и Tidal Focus.',
      pts: [
        [0, 'Convection', 5], [0, 'Concussion', 5], [0, 'Elemental Devastation', 3], [0, 'Elemental Alacrity', 3],
        [0, 'Elemental Focus', 1], [0, 'Elemental Warding', 3], [0, 'Eye of the Storm', 3], [0, 'Earthbound', 1],
        [0, 'Elemental Fury', 1], [0, 'Elemental Precision', 3], [0, 'Elemental Reach', 2], [0, 'Lightning Mastery', 5],
        [2, 'Improved Healing Wave', 5], [2, 'Tidal Focus', 5], [2, 'Healing Focus', 3], [2, 'Totemic Focus', 3]
      ]
    }
  ]
};

export function curatedFor(cls, D, T) {
  const specs = SPECS[cls];
  if (!specs) return [];
  const byName = new Map(T.map(x => [x.tree + ':' + x.name, x]));
  const out = [];
  for (const s of specs) {
    const ranks = {};
    let ok = true;
    for (const [ti, name, n] of s.pts) {
      const t = byName.get(ti + ':' + name);
      if (!t || n > t.max) { ok = false; break; }
      ranks[t.key] = n;
    }
    if (!ok) continue;
    // If sum is slightly short due to patch changes, try legal fill; otherwise require exact legal 51
    if (E.sum(ranks) !== 51 || !E.legal(T, ranks)) continue;
    out.push({
      site: 'WoW Help',
      label: s.label,
      kind: s.kind,
      page: s.kind === 'pvp' ? 'pvp' : s.kind === 'level' ? 'leveling' : 'raid pve healer',
      how: 'куриран',
      note: s.note,
      pref: 2.2,
      ranks
    });
  }
  return out;
}
