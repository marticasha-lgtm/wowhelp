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
      label: 'Holy Дънжън & AoE Хийлър (Holy Nova + Prayer)', kind: 'pve',
      note: 'Вариант за 5-ма дънжъни и групово лекуване с Holy Nova, Blessed Recovery и Prayer of Mending (7-ми ред).',
      pts: [
        [0, 'Power in Light', 5], [0, 'Twin Disciplines', 5], [0, 'Silent Resolve', 3], [0, 'Mental Agility', 3], [0, 'Meditation', 3],
        [1, 'Improved Renew', 3], [1, 'Holy Specialization', 5], [1, 'Divine Fury', 5], [1, 'Holy Nova', 1], [1, 'Blessed Recovery', 3],
        [1, 'Inspiration', 3], [1, 'Improved Healing', 3], [1, 'Spirit of Redemption', 1], [1, 'Spiritual Guidance', 4],
        [1, 'Spiritual Healing', 3], [1, 'Prayer of Mending', 1]
      ]
    },
    {
      label: 'Discipline PvP / Оцеляване (Power Infusion)', kind: 'pvp',
      note: 'PvP Discipline хийлър с Martyrdom, Improved Inner Fire, Mana Burn, Penance и Power Infusion (7-ми ред).',
      pts: [
        [0, 'Power in Light', 5], [0, 'Twin Disciplines', 5], [0, 'Mental Strength', 5], [0, 'Martyrdom', 2],
        [0, 'Inner Focus', 1], [0, 'Improved Power Word: Shield', 3], [0, 'Meditation', 3], [0, 'Improved Inner Fire', 3],
        [0, 'Improved Mana Burn', 2], [0, 'Soul Warding', 1], [0, 'Penance', 1], [0, 'Renewed Hope', 5], [0, 'Divine Aegis', 3], [0, 'Power Infusion', 1],
        [1, 'Improved Renew', 3], [1, 'Holy Specialization', 5], [1, 'Divine Fury', 3]
      ]
    },
    {
      label: 'Shadow Вдигане на нива (Wand + Shadowform)', kind: 'level',
      note: 'Най-бързият билд за вдигане на нива: Wand Specialization + Spirit Tap + Shadowform (7-ми ред). Може да лекува дънжъни до 50+.',
      pts: [
        [0, 'Wand Specialization', 2], [0, 'Power in Light', 3], [0, 'Twin Disciplines', 5], [0, 'Mental Strength', 3], [0, 'Meditation', 3],
        [2, 'Spirit Tap', 5], [2, 'Shadow Focus', 5], [2, 'Improved Mind Blast', 5], [2, 'Improved Shadow Word: Pain', 2],
        [2, 'Shadow Reach', 2], [2, 'Mind Flay', 1], [2, 'Improved Mind Flay', 2], [2, 'Dark Inspiration', 3],
        [2, 'Vampiric Embrace', 1], [2, 'Shadow Weaving', 3], [2, 'Darkness', 5], [2, 'Shadowform', 1]
      ]
    },
    {
      label: 'Shadow PvP (Silence + Shadowform)', kind: 'pvp',
      note: 'PvP билд с Blackout, Improved Psychic Scream, Silence и Shadowform (7-ми ред).',
      pts: [
        [0, 'Power in Light', 5], [0, 'Twin Disciplines', 5], [0, 'Martyrdom', 2], [0, 'Improved Power Word: Shield', 3],
        [2, 'Blackout', 5], [2, 'Shadow Focus', 3], [2, 'Improved Mind Blast', 5], [2, 'Improved Shadow Word: Pain', 2],
        [2, 'Shadow Reach', 2], [2, 'Improved Psychic Scream', 2], [2, 'Mind Flay', 1], [2, 'Improved Mind Flay', 2],
        [2, 'Vampiric Embrace', 1], [2, 'Shadow Weaving', 3], [2, 'Silence', 1], [2, 'Devouring Contagion', 2],
        [2, 'Early Demise', 1], [2, 'Darkness', 5], [2, 'Shadowform', 1]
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
      label: 'Restoration PvP / Мобилен Хийлър (Wild Growth)', kind: 'pvp',
      note: 'Мобилен PvP и дънжън хийлър с Feral Charge, Nature\'s Swiftness, Swiftmend и Wild Growth (7-ми ред).',
      pts: [
        [1, 'Ferocity', 5], [1, 'Feral Swiftness', 2], [1, 'Brutal Impact', 2], [1, 'Feral Charge', 1], [1, 'Thick Hide', 3],
        [2, 'Nature\'s Focus', 5], [2, 'Heart of the Wild', 5], [2, 'Naturalist', 5], [2, 'Reflection', 3],
        [2, 'Gift of Nature', 5], [2, 'Bloom', 1], [2, 'Tranquil Spirit', 3], [2, 'Improved Rejuvenation', 3],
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
      label: 'Balance PvP (Moonkin Form + Eclipse)', kind: 'pvp',
      note: 'PvP кастър с Moonkin Form (7-ми ред), Eclipse, Insect Swarm и Reflection.',
      pts: [
        [0, 'Starlight Wrath', 5], [0, 'Genesis', 5], [0, 'Moonglow', 3], [0, 'Moon and Stars', 2], [0, 'Nature\'s Majesty', 2],
        [0, 'Nature\'s Reach', 2], [0, 'Nature\'s Splendor', 1], [0, 'Insect Swarm', 1], [0, 'Vengeance', 5],
        [0, 'Nature\'s Grace', 1], [0, 'Eclipse', 3], [0, 'Dreamstate', 5], [0, 'Moonkin Form', 1],
        [2, 'Nature\'s Focus', 5], [2, 'Heart of the Wild', 5], [2, 'Naturalist', 2], [2, 'Reflection', 3]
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
      label: 'Holy PvP / Шокадин (Holy Shock + Light\'s Vigil)', kind: 'pvp',
      note: 'PvP и дънжън Holy билд с Improved Hammer of Justice, Divine Favor, Holy Shock и Light\'s Vigil (7-ми ред).',
      pts: [
        [0, 'Spiritual Focus', 5], [0, 'Divine Strength', 5], [0, 'Healing Light', 3], [0, 'Reverence', 2],
        [0, 'Purifying Power', 2], [0, 'Divine Favor', 1], [0, 'Illumination', 5], [0, 'Infusion of Light', 2],
        [0, 'Holy Shock', 1], [0, 'Boundless Light', 2], [0, 'Holy Power', 5], [0, 'Light\'s Vigil', 1],
        [1, 'Divine Intellect', 5], [1, 'Redoubt', 5], [1, 'Guardian\'s Favor', 2], [1, 'Improved Hammer of Justice', 3], [1, 'Templar\'s Bulwark', 1], [1, 'Sacred Duty', 1]
      ]
    },
    {
      label: 'Protection AoE / Дънжън Танк (Shieldsworn)', kind: 'pve',
      note: 'AoE фармене и 5-ма дънжън танк с Reckoning, Holy Shield, Consecrated Ground и Shieldsworn (7-ми ред).',
      pts: [
        [0, 'Spiritual Focus', 5], [0, 'Divine Strength', 5], [0, 'Healing Light', 3],
        [1, 'Divine Intellect', 5], [1, 'Redoubt', 5], [1, 'Precision', 3], [1, 'Sacred Duty', 2],
        [1, 'Templar\'s Bulwark', 1], [1, 'Shield Specialization', 2], [1, 'Toughness', 5], [1, 'Improved Righteous Fury', 3],
        [1, 'Anticipation', 3], [1, 'Holy Shield', 1], [1, 'Reckoning', 4], [1, 'Iron Creed', 3], [1, 'Shieldsworn', 1]
      ]
    },
    {
      label: 'Retribution Вдигане на нива / PvP (Unsealed Wrath)', kind: 'level',
      note: 'Удобен билд за куестове и PvP с Pursuit of Justice, Seal of Command, Repentance и Unsealed Wrath (7-ми ред).',
      pts: [
        [0, 'Divine Strength', 5], [0, 'Spiritual Focus', 5], [0, 'Healing Light', 1],
        [1, 'Divine Intellect', 5], [1, 'Precision', 3],
        [2, 'Benediction', 5], [2, 'Improved Judgement', 2], [2, 'Conviction', 3], [2, 'Sanctified Judgement', 3],
        [2, 'Seal of Command', 1], [2, 'Pursuit of Justice', 2], [2, 'Sacred Arbiter', 1], [2, 'Two-Handed Weapon Specialization', 3],
        [2, 'Repentance', 1], [2, 'Vengeance', 3], [2, 'Eye for an Eye', 2], [2, 'Champion of the Light', 5], [2, 'Unsealed Wrath', 1]
      ]
    },
    {
      label: 'Retribution PvP (Repentance + Unsealed Wrath)', kind: 'pvp',
      note: 'PvP Retribution с Eye for an Eye, Pursuit of Justice, Repentance и Unsealed Wrath (7-ми ред).',
      pts: [
        [0, 'Divine Strength', 5], [0, 'Spiritual Focus', 5], [0, 'Healing Light', 1],
        [1, 'Divine Intellect', 5], [1, 'Guardian\'s Favor', 2],
        [2, 'Deflection', 2], [2, 'Benediction', 5], [2, 'Improved Judgement', 2], [2, 'Conviction', 3], [2, 'Sanctified Judgement', 3],
        [2, 'Seal of Command', 1], [2, 'Pursuit of Justice', 2], [2, 'Eye for an Eye', 2], [2, 'Two-Handed Weapon Specialization', 3],
        [2, 'Repentance', 1], [2, 'Vengeance', 3], [2, 'Champion of the Light', 5], [2, 'Unsealed Wrath', 1]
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
      label: 'Restoration PvP / Оцеляване (Riptide + NS)', kind: 'pvp',
      note: 'PvP Restoration с Elemental Warding, Nature\'s Swiftness, Ancestral Healing и Riptide (7-ми ред).',
      pts: [
        [0, 'Convection', 5], [0, 'Concussion', 5], [0, 'Elemental Warding', 3], [0, 'Elemental Focus', 1],
        [2, 'Improved Healing Wave', 5], [2, 'Tidal Focus', 5], [2, 'Mindfulness', 3], [2, 'Natural Grace', 3],
        [2, 'Ancestral Healing', 3], [2, 'Healing Focus', 3], [2, 'Water Shield', 1], [2, 'Tidal Mastery', 5],
        [2, 'Mana Tide Totem', 1], [2, 'Healing Way', 3], [2, 'Nature\'s Swiftness', 1], [2, 'Purification', 3], [2, 'Riptide', 1]
      ]
    },
    {
      label: 'Elemental PvP (Lightning Mastery + Overload)', kind: 'pvp',
      note: 'Мощен PvP бърст с Lightning Overload, Elemental Fury и Lightning Mastery (7-ми ред).',
      pts: [
        [0, 'Convection', 5], [0, 'Concussion', 5], [0, 'Elemental Alacrity', 3], [0, 'Reverberation', 2],
        [0, 'Elemental Focus', 1], [0, 'Elemental Warding', 3], [0, 'Eye of the Storm', 3], [0, 'Earthbound', 1],
        [0, 'Elemental Reach', 2], [0, 'Call of Thunder', 1], [0, 'Lightning Overload', 3], [0, 'Elemental Fury', 5], [0, 'Lightning Mastery', 1],
        [2, 'Improved Healing Wave', 5], [2, 'Tidal Focus', 5], [2, 'Healing Focus', 3], [2, 'Natural Grace', 3]
      ]
    }
  ],
  warrior: [
    {
      label: 'Protection Дънжън & Контрол Танк (Shield Slam)', kind: 'pve',
      note: 'Сигурен танк за дънжъни и рейдове с Improved Thunder Clap, Last Stand, Bastion и Shield Slam (7-ми ред).',
      pts: [
        [0, 'Deflection', 5], [0, 'Improved Charge', 2], [0, 'Improved Tactical Mastery', 3], [0, 'Anger Management', 1],
        [1, 'Cruelty', 5],
        [2, 'Improved Bloodrage', 2], [2, 'Shield Specialization', 5], [2, 'Anticipation', 5], [2, 'Improved Thunder Clap', 3],
        [2, 'Last Stand', 1], [2, 'Master of Defense', 2], [2, 'Defiance', 3], [2, 'Improved Sunder Armor', 3],
        [2, 'Vanguard', 1], [2, 'Concussion Blow', 1], [2, 'Focused Rage', 3], [2, 'Bastion', 5], [2, 'Shield Slam', 1]
      ]
    },
    {
      label: 'Arms Вдигане на нива / PvP (Mortal Strike)', kind: 'level',
      note: 'Класически Arms билд за куестове и PvP с Sweeping Strikes, Improved Hamstring и Mortal Strike (7-ми ред).',
      pts: [
        [0, 'Deflection', 5], [0, 'Improved Rend', 3], [0, 'Improved Charge', 2], [0, 'Improved Tactical Mastery', 3],
        [0, 'Improved Overpower', 2], [0, 'Anger Management', 1], [0, 'Deep Wounds', 3], [0, 'Two-Handed Weapon Specialization', 3],
        [0, 'Impale', 2], [0, 'Sweeping Strikes', 1], [0, 'Weaponmaster', 5], [0, 'Improved Hamstring', 3], [0, 'Mortal Strike', 1],
        [1, 'Cruelty', 5], [1, 'Unbridled Wrath', 5], [1, 'Piercing Howl', 1], [1, 'Enrage', 5], [1, 'Booming Voice', 1]
      ]
    },
    {
      label: 'Arms PvP (Mortal Strike + Piercing Howl)', kind: 'pvp',
      note: 'PvP Arms с Mortal Strike (7-ми ред), Improved Hamstring, Piercing Howl и Enrage.',
      pts: [
        [0, 'Deflection', 5], [0, 'Improved Rend', 3], [0, 'Improved Charge', 2], [0, 'Improved Tactical Mastery', 3],
        [0, 'Improved Overpower', 2], [0, 'Anger Management', 1], [0, 'Deep Wounds', 3], [0, 'Two-Handed Weapon Specialization', 3],
        [0, 'Impale', 2], [0, 'Sweeping Strikes', 1], [0, 'Weaponmaster', 5], [0, 'Improved Hamstring', 3], [0, 'Mortal Strike', 1],
        [1, 'Cruelty', 5], [1, 'Booming Voice', 5], [1, 'Piercing Howl', 1], [1, 'Blood Craze', 3], [1, 'Enrage', 3]
      ]
    }
  ],
  hunter: [
    {
      label: 'Beast Mastery Вдигане на нива (Bestial Wrath)', kind: 'level',
      note: 'Най-лесният билд за соло вдигане на нива: силен пет, Spirit Bond, Frenzy и Bestial Wrath (7-ми ред).',
      pts: [
        [0, 'Deadly Aspects', 5], [0, 'Endurance Training', 5], [0, 'Focused Fire', 2], [0, 'Pathfinding', 2],
        [0, 'Bestial Swiftness', 1], [0, 'Unleashed Fury', 5], [0, 'Ferocity', 5], [0, 'Spirit Bond', 2],
        [0, 'Intimidation', 1], [0, 'Bestial Discipline', 2], [0, 'Frenzy', 5], [0, 'Bestial Wrath', 1],
        [1, 'Lethal Attacks', 5], [1, 'Hawk Eye', 3], [1, 'Efficiency', 5], [1, 'Rapid Killing', 2]
      ]
    },
    {
      label: 'Beast Mastery PvP (Bestial Wrath + Concussive)', kind: 'pvp',
      note: 'PvP билд с Bestial Wrath (7-ми ред), Intimidation, Improved Concussive Shot и Rapid Killing.',
      pts: [
        [0, 'Deadly Aspects', 5], [0, 'Endurance Training', 5], [0, 'Focused Fire', 2], [0, 'Pathfinding', 2],
        [0, 'Bestial Swiftness', 1], [0, 'Unleashed Fury', 5], [0, 'Ferocity', 5], [0, 'Intimidation', 1],
        [0, 'Bestial Discipline', 2], [0, 'Frenzy', 5], [0, 'Bestial Wrath', 1],
        [1, 'Improved Concussive Shot', 5], [1, 'Lethal Attacks', 5], [1, 'Careful Aim', 5], [1, 'Rapid Killing', 2]
      ]
    }
  ],
  rogue: [
    {
      label: 'Combat Вдигане на нива (Adrenaline Rush + Riposte)', kind: 'level',
      note: 'Бързо соло вдигане на нива с мечове/боздугани, Riposte, Blade Flurry и Adrenaline Rush (7-ми ред).',
      pts: [
        [0, 'Remorseless Attacks', 2], [0, 'Malice', 5], [0, 'Ruthlessness', 3], [0, 'Improved Slice and Dice', 2], [0, 'Lethality', 2],
        [1, 'Coup de Grace', 3], [1, 'Efficient Strikes', 2], [1, 'Deflection', 3], [1, 'Precision', 3],
        [1, 'Endurance', 2], [1, 'Riposte', 1], [1, 'Weapon Expertise', 2], [1, 'Aggression', 3],
        [1, 'Dual Wield Specialization', 2], [1, 'Blade Flurry', 1], [1, 'Hack and Slash', 5],
        [1, 'Flash of Steel', 5], [1, 'Adrenaline Rush', 1],
        [2, 'Opportunity', 4]
      ]
    },
    {
      label: 'Subtlety PvP (Death Mark + Preparation)', kind: 'pvp',
      note: 'Класически PvP Rogue с Preparation, Hemorrhage, Dirty Deeds и Death Mark (7-ми ред).',
      pts: [
        [0, 'Improved Gouge', 3], [0, 'Malice', 5], [0, 'Ruthlessness', 3], [0, 'Vigor', 1], [0, 'Lethality', 2],
        [2, 'Master of Deception', 3], [2, 'Opportunity', 5], [2, 'Dirty Deeds', 2], [2, 'Camouflage', 3],
        [2, 'Dirty Tricks', 2], [2, 'Initiative', 3], [2, 'Premeditation', 1], [2, 'Serrated Blades', 3],
        [2, 'Elusiveness', 2], [2, 'Quick Getaway', 2], [2, 'Preparation', 1], [2, 'Hemorrhage', 1],
        [2, 'Boot Knife', 5], [2, 'Death Mark', 1],
        [1, 'Coup de Grace', 3]
      ]
    }
  ],
  mage: [
    {
      label: 'Frost Вдигане на нива / AoE (Ice Barrier)', kind: 'level',
      note: 'Най-сигурният билд за вдигане на нива и AoE фармене: Improved Blizzard, Cold Snap и Ice Barrier (7-ми ред).',
      pts: [
        [0, 'Wand Specialization', 2], [0, 'Arcane Resilience', 3], [0, 'Arcane Subtlety', 2], [0, 'Arcane Concentration', 4],
        [2, 'Improved Frostbolt', 5], [2, 'Precision', 3], [2, 'Ice Shards', 5], [2, 'Improved Frost Nova', 2],
        [2, 'Permafrost', 3], [2, 'Frost Channeling', 3], [2, 'Improved Blizzard', 3], [2, 'Ice Lance', 1],
        [2, 'Arctic Reach', 2], [2, 'Ice Block', 1], [2, 'Shatter', 3], [2, 'Cold Snap', 1],
        [2, 'Fingers of Frost', 2], [2, 'Winter\'s Chill', 5], [2, 'Ice Barrier', 1]
      ]
    },
    {
      label: 'Frost PvP (Shatter + Ice Barrier)', kind: 'pvp',
      note: 'Класически PvP Frost Mage с Frostbite, Shatter, Ice Block, Cold Snap и Ice Barrier (7-ми ред).',
      pts: [
        [0, 'Improved Channeling', 2], [0, 'Arcane Resilience', 3], [0, 'Arcane Subtlety', 2], [0, 'Arcane Concentration', 5],
        [2, 'Improved Frostbolt', 5], [2, 'Precision', 3], [2, 'Ice Shards', 5], [2, 'Frostbite', 3],
        [2, 'Improved Frost Nova', 2], [2, 'Permafrost', 3], [2, 'Ice Lance', 1], [2, 'Arctic Reach', 2],
        [2, 'Ice Block', 1], [2, 'Shatter', 3], [2, 'Improved Cone of Cold', 3], [2, 'Cold Snap', 1],
        [2, 'Fingers of Frost', 2], [2, 'Winter\'s Chill', 4], [2, 'Ice Barrier', 1]
      ]
    }
  ],
  warlock: [
    {
      label: 'Affliction Вдигане на нива (Wrack + Siphon Life)', kind: 'level',
      note: 'Нулева почивка при вдигане на нива: Improved Life Tap, Siphon Life, Drain Tanking и Wrack (7-ми ред).',
      pts: [
        [0, 'Improved Life Tap', 2], [0, 'Suppression', 5], [0, 'Improved Corruption', 5], [0, 'Grim Reach', 2],
        [0, 'Improved Drains', 3], [0, 'Improved Bane of Agony', 2], [0, 'Fel Concentration', 3], [0, 'Pandemic', 3],
        [0, 'Malevolence', 5], [0, 'Nightfall', 2], [0, 'Siphon Life', 1], [0, 'Soul Siphon', 3],
        [0, 'Shadow Mastery', 5], [0, 'Wrack', 1],
        [1, 'Demonic Embrace', 5], [1, 'Improved Voidwalker', 3], [1, 'Fel Vitality', 1]
      ]
    },
    {
      label: 'Destruction PvP (Conflagrate + Incinerate)', kind: 'pvp',
      note: 'Взривен PvP бърст със Shadowburn, Conflagrate, Bane of Havoc и Incinerate (7-ми ред).',
      pts: [
        [0, 'Improved Corruption', 5], [0, 'Improved Life Tap', 2], [0, 'Suppression', 3],
        [2, 'Destructive Reach', 2], [2, 'Improved Shadow Bolt', 5], [2, 'Bane', 5], [2, 'Cataclysm', 3],
        [2, 'Aftermath', 5], [2, 'Ruin', 5], [2, 'Shadowburn', 1], [2, 'Intensity', 3], [2, 'Conflagrate', 1],
        [2, 'Pyroclasm', 2], [2, 'Bane of Havoc', 1], [2, 'Fire and Brimstone', 2], [2, 'Shadow and Flame', 5], [2, 'Incinerate', 1]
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
    if (!ok || E.sum(ranks) !== 51 || !E.legal(T, ranks)) continue;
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
