import { TWEEZERS_SVG } from '../ui/choice.js';
import { DEFAULT_LOOK, tintFor } from './look.js';

// Alle Fälle der Tierpraxis (F6–F9: Bello, F-10: drei weitere Hunde).
// Jeder Fall ist reine Beschreibung: wer kommt, was erzählt wird, was die Werkzeuge
// zeigen, welche Diagnose stimmt und wie behandelt wird. Der Ablauf steht in patientCase.js.

export const CASE_MODELS = [
  { key: 'Owner', file: 'characters/Farmer.glb' },
  { key: 'OwnerMen', file: 'characters/MenCasual.glb' },
  { key: 'Bello', file: 'animals/Husky.glb' },
  { key: 'Panda', file: 'animals/Panda.glb' },
  // Shiba-Hunde nutzen das Modell von Lela (Schlüssel „Lela“), nur anders gefärbt
];

const CLARA = { who: 'Clara', face: '👩‍⚕️' };

// Werkzeuge für die Untersuchung: Standard-Ergebnis „alles gut“, je Fall überschreibbar
const EXAM_TOOLS = [
  { id: 'stethoscope', icon: '🩺', name: 'Stethoskop' },
  { id: 'thermometer', icon: '🌡️', name: 'Thermometer' },
  { id: 'magnifier', icon: '🔍', name: 'Lupe' },
  { id: 'scale', icon: '⚖️', name: 'Waage' },
];

// Alles, womit Clara behandeln kann; jeder Fall zeigt vier davon
export const TREATMENT_TOOLS = {
  tweezers: { id: 'tweezers', icon: TWEEZERS_SVG, name: 'Pinzette' },
  plaster: { id: 'plaster', icon: '🩹', name: 'Pflaster' },
  syringe: { id: 'syringe', icon: '💉', name: 'Spritze' },
  pill: { id: 'pill', icon: '💊', name: 'Tablette' },
  shampoo: { id: 'shampoo', icon: '🧴', name: 'Shampoo' },
  water: { id: 'water', icon: '💧', name: 'Wasser' },
  softFood: { id: 'softFood', icon: '🥣', name: 'Weiches Futter' },
  hotWaterBottle: { id: 'hotWaterBottle', icon: '♨️', name: 'Wärmflasche' },
  blanket: { id: 'blanket', icon: '🧸', name: 'Kuscheln und Ruhe' },
  bamboo: { id: 'bamboo', icon: '🎋', name: 'Bambus' },
};

// Der Panda (F-12) ist eine Figur mit eigenen Animationsnamen und läuft auf zwei Beinen
const PANDA = {
  key: 'Panda',
  hide: ['Headband'],
  anims: {
    Gallop: 'Run',
    Gallop_Jump: 'Jump',
    Eating: 'Sitting_Eating',
    Idle_HitReact_Left: 'HitReact',
    Idle_HitReact_Right: 'HitReact',
    Idle_2: 'Wave',
    Idle_2_HeadLow: 'Sitting_Idle',
  },
};
const ZOO_KEEPER = {
  name: 'Zoowärterin Jule',
  face: '👩‍🌾',
  key: 'Clara_Casual',
  height: 1.32,
  tint: tintFor({ ...DEFAULT_LOOK, outfit: 'Casual', hair: '#c9773f', skin: '#f3cdb3', top: '#9fbf86', bottom: '#c9b48f', shoes: '#7d6e68' }),
};

/** Baut die Werkzeugliste der Untersuchung aus den Ergebnissen eines Falls. */
export function examTools(results) {
  return EXAM_TOOLS.map((t) => ({ ...t, ...results[t.id] }));
}

export const CASES = [
  // ---------------------------------------------------------------- Bello (F6–F9)
  {
    id: 'bello',
    call: { pics: ['📞', '🐕', '🦵'], text: 'Hallo, hier ist Herr Sommer! Mein Bello humpelt. Dürfen wir gleich kommen?' },
    owner: {
      name: 'Herr Sommer',
      face: '👨‍🌾',
      key: 'Owner',
      height: 1.38,
      tint: { LightBlue: '#b7d3ea', Brown: '#b58c74', Brown2: '#8f6b5a', Beige: '#efe0c6', Red: '#f2a9a2', Skin: '#efc6a8' },
    },
    animal: {
      name: 'Bello',
      key: 'Bello',
      height: 0.6,
      mood: 'limp',
      tint: { Material: '#8e95a6', 'Material.001': '#f6f2ec', 'Material.006': '#5b4844', 'Material.003': '#ffffff' },
    },
    story: [
      { pics: ['👋', '🐕'], text: 'Hallo, Frau Doktor! Das ist mein Hund Bello.' },
      { pics: ['🐕', '🦵', '🤕'], text: 'Bello humpelt seit heute Morgen.' },
      { pics: ['🎾', '❌', '😢'], text: 'Er will nicht mal mehr mit dem Ball spielen.' },
      { clara: true, pics: ['🩺', '🐾'], text: 'Oh je, armer Bello! Ich schaue mir das gleich an.' },
    ],
    exam: {
      stethoscope: { pics: ['💓', '✅'], text: 'Herz und Atmung: alles gut.' },
      thermometer: { pics: ['🌡️', '✅'], text: '38,5 Grad: kein Fieber.' },
      magnifier: { pics: ['🐾', '❗'], text: 'In der Pfote steckt etwas Spitzes!', show: ['thorn'], flinch: true },
      scale: { pics: ['⚖️', '✅'], text: '24 Kilo: genau richtig.' },
    },
    afterExam: { pics: ['🔍', '🐾', '💡'], text: 'Ich habe etwas in Bellos Pfote gefunden!' },
    diagnosis: {
      question: { pics: ['🐕', '❓'], text: 'Was hat Bello?' },
      options: [
        { id: 'fever', icon: '🤒', name: 'Fieber', hint: { pics: ['🌡️', '✅'], text: 'Das Thermometer sagt: kein Fieber. Was hat die Lupe gefunden?' } },
        { id: 'thorn', icon: '🌵', name: 'Dorn in der Pfote' },
        { id: 'tummy', icon: '🤢', name: 'Bauchweh', hint: { pics: ['🐾', '🤔'], text: 'Bello humpelt doch. Schau mal auf die Pfote!' } },
      ],
      correct: 'thorn',
      success: { pics: ['🌵', '🐾', '✅'], text: 'Genau! Ein Dorn steckt in der Pfote.' },
    },
    tools: ['tweezers', 'plaster', 'syringe', 'pill'],
    treatment: [
      {
        question: { pics: ['🌵', '➡️', '❓'], text: 'Womit holst du den Dorn heraus?' },
        correct: 'tweezers',
        success: { pics: ['🌵', '👋', '✅'], text: 'Raus ist der Dorn! Ganz vorsichtig.' },
        effect: { hide: ['thorn'], flinch: true },
        hints: {
          plaster: { pics: ['🌵', '☝️'], text: 'Erst muss der Dorn raus, dann kommt das Pflaster.' },
          syringe: { pics: ['💉', '🙅'], text: 'Eine Spritze braucht Bello nicht. Der Dorn muss raus!' },
          pill: { pics: ['💊', '🙅'], text: 'Eine Tablette holt den Dorn nicht raus.' },
        },
      },
      {
        question: { pics: ['🐾', '❓'], text: 'Was kommt jetzt auf die Pfote?' },
        correct: 'plaster',
        success: { pics: ['🩹', '🐾', '✅'], text: 'Pflaster drauf, fertig!' },
        effect: { show: ['plaster'] },
        hints: {
          syringe: { pics: ['💉', '🙅'], text: 'Eine Spritze braucht Bello nicht. Die Pfote braucht Schutz.' },
          pill: { pics: ['💊', '🙅'], text: 'Keine Tablette nötig. Die kleine Wunde braucht Schutz.' },
        },
      },
    ],
    afterTreatment: { pics: ['🐕', '🩹', '😊'], text: 'Bello ist wieder gesund!' },
    thanks: [
      { pics: ['🐕', '🎾', '💖'], text: 'Schau mal, Bello springt wieder herum!' },
      { pics: ['🙏', '🪙'], text: 'Vielen Dank, Frau Doktor! Das ist für dich.' },
    ],
    reward: 10,
    bye: { pics: ['👋', '🐕'], text: 'Tschüss, Bello! Gute Besserung!' },
  },

  // ---------------------------------------------------------------- Flocke hat Flöhe (F-10)
  {
    id: 'flocke',
    call: { pics: ['📞', '🐕', '🤚'], text: 'Hallo, hier ist Frau Rose! Meine Flocke kratzt sich ständig. Haben Sie Zeit?' },
    owner: {
      name: 'Frau Rose',
      face: '👩',
      key: 'Clara_Formal',
      height: 1.33,
      tint: tintFor({ ...DEFAULT_LOOK, outfit: 'Formal', hair: '#3e2f2a', skin: '#c99a7c', top: '#c9b3e6', bottom: '#c9b3e6', shoes: '#8f7a9e' }),
    },
    animal: {
      name: 'Flocke',
      key: 'Lela',
      height: 0.55,
      mood: 'scratch',
      tint: { Main: '#f7f1e8', Main_Light: '#ffffff', Black: '#5b4844', Eyes_White: '#ffffff' },
    },
    story: [
      { pics: ['👋', '🐕'], text: 'Guten Tag, Frau Doktor! Das ist meine Flocke.' },
      { pics: ['🐕', '🤚', '😣'], text: 'Flocke kratzt sich die ganze Zeit.' },
      { pics: ['🌙', '😴', '❌'], text: 'Nachts kann sie gar nicht mehr schlafen.' },
      { clara: true, pics: ['🔍', '🐾'], text: 'Arme Flocke! Das schauen wir uns genau an.' },
    ],
    exam: {
      stethoscope: { pics: ['💓', '✅'], text: 'Herz und Atmung: alles gut.' },
      thermometer: { pics: ['🌡️', '✅'], text: '38,6 Grad: kein Fieber.' },
      magnifier: { pics: ['🐕', '⚫', '❗'], text: 'Im Fell krabbeln winzige schwarze Pünktchen!', show: ['fleas'] },
      scale: { pics: ['⚖️', '✅'], text: '9 Kilo: genau richtig.' },
    },
    afterExam: { pics: ['🔍', '⚫', '💡'], text: 'In Flockes Fell wohnen kleine Tierchen!' },
    diagnosis: {
      question: { pics: ['🐕', '❓'], text: 'Was hat Flocke?' },
      options: [
        { id: 'thorn', icon: '🌵', name: 'Dorn in der Pfote', hint: { pics: ['🐾', '✅'], text: 'Flocke humpelt nicht. Was hat die Lupe im Fell gefunden?' } },
        { id: 'fleas', icon: '🐜', name: 'Flöhe' },
        { id: 'fever', icon: '🤒', name: 'Fieber', hint: { pics: ['🌡️', '✅'], text: 'Das Thermometer sagt: kein Fieber.' } },
      ],
      correct: 'fleas',
      success: { pics: ['🐜', '🐕', '✅'], text: 'Genau! Flocke hat Flöhe. Die jucken ganz schön.' },
    },
    tools: ['shampoo', 'water', 'plaster', 'syringe'],
    treatment: [
      {
        question: { pics: ['🐜', '➡️', '❓'], text: 'Womit wäschst du die Flöhe weg?' },
        correct: 'shampoo',
        success: { pics: ['🧴', '🫧', '✅'], text: 'Einschäumen! Die Flöhe mögen das gar nicht.' },
        effect: { show: ['foam'], hide: ['fleas'] },
        hints: {
          water: { pics: ['💧', '☝️'], text: 'Nur Wasser reicht nicht. Erst kommt etwas, das schäumt.' },
          plaster: { pics: ['🩹', '🙅'], text: 'Flocke hat keine Wunde. Die Flöhe müssen weg!' },
          syringe: { pics: ['💉', '🙅'], text: 'Keine Spritze nötig. Wasch die Flöhe einfach weg.' },
        },
      },
      {
        question: { pics: ['🫧', '❓'], text: 'Und jetzt den Schaum …?' },
        correct: 'water',
        success: { pics: ['💧', '🐕', '✨'], text: 'Abgespült! Flocke schüttelt sich trocken.' },
        effect: { hide: ['foam'], flinch: true },
        hints: {
          shampoo: { pics: ['🧴', '☝️'], text: 'Schaum ist schon genug drauf. Jetzt muss er wieder ab.' },
          plaster: { pics: ['🩹', '🙅'], text: 'Kein Pflaster nötig. Der Schaum muss runter.' },
          syringe: { pics: ['💉', '🙅'], text: 'Keine Spritze nötig. Der Schaum muss runter.' },
        },
      },
    ],
    afterTreatment: { pics: ['🐕', '✨', '😊'], text: 'Flocke ist alle Flöhe los!' },
    thanks: [
      { pics: ['🐕', '😊', '💖'], text: 'Sie kratzt sich gar nicht mehr. Wie schön!' },
      { pics: ['🙏', '🪙'], text: 'Danke, Frau Doktor! Das ist für Sie.' },
    ],
    reward: 10,
    bye: { pics: ['👋', '🐕'], text: 'Tschüss, Flocke! Schlaf heute Nacht gut!' },
  },

  // ---------------------------------------------------------------- Rudi hat Fieber (F-10)
  {
    id: 'rudi',
    call: { pics: ['📞', '🐕', '🥵'], text: 'Hallo, hier ist Herr Klein! Mein Rudi ist so heiß und müde. Können wir vorbeikommen?' },
    owner: {
      name: 'Herr Klein',
      face: '👨',
      key: 'OwnerMen',
      height: 1.4,
      tint: { Purple: '#a9c7a0', White: '#f3ede2', LightBlue: '#8fa6c4', Hair: '#4a3a32', Skin: '#e8b996' },
    },
    animal: {
      name: 'Rudi',
      key: 'Bello',
      height: 0.62,
      mood: 'tired',
      tint: { Material: '#b0835e', 'Material.001': '#f3e3cf', 'Material.006': '#5b4844', 'Material.003': '#ffffff' },
    },
    story: [
      { pics: ['👋', '🐕'], text: 'Hallo, Frau Doktor! Das ist Rudi.' },
      { pics: ['🐕', '🥵', '😴'], text: 'Rudi ist so müde und fühlt sich ganz heiß an.' },
      { pics: ['🛏️', '🐕', '😢'], text: 'Er will nur noch liegen und nicht spielen.' },
      { clara: true, pics: ['🩺', '🐾'], text: 'Armer Rudi! Ich untersuche dich gleich.' },
    ],
    exam: {
      stethoscope: { pics: ['💓', '💨'], text: 'Das Herz schlägt etwas schnell.' },
      thermometer: { pics: ['🌡️', '🔥', '❗'], text: '40,1 Grad: Rudi hat hohe Temperatur!', flinch: true },
      magnifier: { pics: ['🐾', '✅'], text: 'Fell und Pfoten: alles gut.' },
      scale: { pics: ['⚖️', '✅'], text: '28 Kilo: genau richtig.' },
    },
    afterExam: { pics: ['🌡️', '🔥', '💡'], text: 'Rudi ist viel zu warm!' },
    diagnosis: {
      question: { pics: ['🐕', '❓'], text: 'Was hat Rudi?' },
      options: [
        { id: 'fleas', icon: '🐜', name: 'Flöhe', hint: { pics: ['🔍', '✅'], text: 'Im Fell ist nichts. Was hat das Thermometer gezeigt?' } },
        { id: 'thorn', icon: '🌵', name: 'Dorn in der Pfote', hint: { pics: ['🐾', '✅'], text: 'Die Pfoten sind in Ordnung. Schau aufs Thermometer!' } },
        { id: 'fever', icon: '🤒', name: 'Fieber' },
      ],
      correct: 'fever',
      success: { pics: ['🤒', '🐕', '✅'], text: 'Genau! Rudi hat Fieber.' },
    },
    tools: ['pill', 'water', 'shampoo', 'plaster'],
    treatment: [
      {
        question: { pics: ['🤒', '➡️', '❓'], text: 'Was hilft gegen das Fieber?' },
        correct: 'pill',
        success: { pics: ['💊', '🐕', '✅'], text: 'Eine Tablette gegen das Fieber, ganz tapfer!' },
        hints: {
          water: { pics: ['💧', '☝️'], text: 'Wasser ist gut, aber zuerst braucht Rudi Medizin.' },
          shampoo: { pics: ['🧴', '🙅'], text: 'Baden hilft nicht gegen Fieber.' },
          plaster: { pics: ['🩹', '🙅'], text: 'Rudi hat keine Wunde. Er braucht Medizin.' },
        },
      },
      {
        question: { pics: ['🐕', '🥵', '❓'], text: 'Was braucht Rudi jetzt ganz viel?' },
        correct: 'water',
        success: { pics: ['💧', '🐕', '😊'], text: 'Viel trinken! Das hilft Rudi beim Gesundwerden.' },
        effect: { anim: 'Eating', duration: 1.6, rested: true },
        hints: {
          pill: { pics: ['💊', '☝️'], text: 'Eine Tablette reicht. Jetzt braucht er etwas zu trinken.' },
          shampoo: { pics: ['🧴', '🙅'], text: 'Baden hilft nicht gegen Fieber.' },
          plaster: { pics: ['🩹', '🙅'], text: 'Rudi hat keine Wunde.' },
        },
      },
    ],
    afterTreatment: { pics: ['🐕', '🌡️', '😊'], text: 'Das Fieber geht schon runter!' },
    thanks: [
      { pics: ['🐕', '💪', '💖'], text: 'Rudi wedelt schon wieder mit dem Schwanz!' },
      { pics: ['🙏', '🪙'], text: 'Vielen Dank, Frau Doktor! Das ist für dich.' },
    ],
    reward: 10,
    bye: { pics: ['👋', '🐕'], text: 'Tschüss, Rudi! Ruh dich gut aus!' },
  },

  // ---------------------------------------------------------------- Krümel frisst nicht (F-10)
  {
    id: 'kruemel',
    call: { pics: ['📞', '🐕', '🥣'], text: 'Hallo, hier ist Oma Hilde! Mein Krümel frisst nicht mehr. Darf ich kommen?' },
    owner: {
      name: 'Oma Hilde',
      face: '👵',
      key: 'Clara_Casual',
      height: 1.25,
      tint: tintFor({ ...DEFAULT_LOOK, outfit: 'Casual', hair: '#e4e1dc', skin: '#efc6a8', top: '#e6a9b5', bottom: '#8f8fae', shoes: '#7d6e68' }),
    },
    animal: {
      name: 'Krümel',
      key: 'Lela',
      height: 0.5,
      mood: 'tired',
      tint: { Main: '#6b5145', Main_Light: '#e9c9a2', Black: '#2f2624', Eyes_White: '#ffffff' },
    },
    story: [
      { pics: ['👋', '🐕'], text: 'Hallo, Frau Doktor! Das ist mein Krümel.' },
      { pics: ['🐕', '🥣', '❌'], text: 'Krümel frisst seit gestern nichts mehr.' },
      { pics: ['🦴', '💖', '😢'], text: 'Dabei mag er sein Futter doch so gern!' },
      { clara: true, pics: ['🩺', '🐾'], text: 'Oh je, Krümel! Ich finde heraus, was los ist.' },
    ],
    exam: {
      stethoscope: { pics: ['💓', '✅'], text: 'Herz und Atmung: alles gut.' },
      thermometer: { pics: ['🌡️', '✅'], text: '38,4 Grad: kein Fieber.' },
      magnifier: { pics: ['👄', '🪵', '❗'], text: 'Im Maul klemmt ein Holzsplitter zwischen den Zähnen!', show: ['splinter'], flinch: true },
      scale: { pics: ['⚖️', '🤏'], text: '7 Kilo: ein bisschen leichter als sonst.' },
    },
    afterExam: { pics: ['🔍', '👄', '💡'], text: 'Ich habe etwas in Krümels Maul gefunden!' },
    diagnosis: {
      question: { pics: ['🐕', '❓'], text: 'Warum frisst Krümel nicht?' },
      options: [
        { id: 'fever', icon: '🤒', name: 'Fieber', hint: { pics: ['🌡️', '✅'], text: 'Das Thermometer sagt: kein Fieber. Was hat die Lupe gefunden?' } },
        { id: 'tummy', icon: '🤢', name: 'Bauchweh', hint: { pics: ['🔍', '👄'], text: 'Die Lupe hat im Maul etwas entdeckt. Was war das?' } },
        { id: 'splinter', icon: '🪵', name: 'Splitter im Maul' },
      ],
      correct: 'splinter',
      success: { pics: ['🪵', '👄', '✅'], text: 'Genau! Mit dem Splitter tut das Kauen weh.' },
    },
    tools: ['tweezers', 'softFood', 'syringe', 'plaster'],
    treatment: [
      {
        question: { pics: ['🪵', '➡️', '❓'], text: 'Womit holst du den Splitter heraus?' },
        correct: 'tweezers',
        success: { pics: ['🪵', '👋', '✅'], text: 'Raus ist der Splitter! Ganz vorsichtig.' },
        effect: { hide: ['splinter'], flinch: true },
        hints: {
          softFood: { pics: ['🥣', '☝️'], text: 'Erst muss der Splitter raus, dann kann Krümel fressen.' },
          syringe: { pics: ['💉', '🙅'], text: 'Eine Spritze holt den Splitter nicht raus.' },
          plaster: { pics: ['🩹', '🙅'], text: 'Ein Pflaster hält im Maul nicht. Der Splitter muss raus!' },
        },
      },
      {
        question: { pics: ['🐕', '🍽️', '❓'], text: 'Was darf Krümel jetzt fressen?' },
        correct: 'softFood',
        success: { pics: ['🥣', '🐕', '😋'], text: 'Weiches Futter tut dem Maul gut. Mampf!' },
        effect: { anim: 'Eating', duration: 1.8, rested: true },
        hints: {
          tweezers: { pics: ['🪵', '✅'], text: 'Der Splitter ist schon raus. Krümel hat Hunger!' },
          syringe: { pics: ['💉', '🙅'], text: 'Keine Spritze nötig. Krümel hat Hunger!' },
          plaster: { pics: ['🩹', '🙅'], text: 'Kein Pflaster nötig. Krümel hat Hunger!' },
        },
      },
    ],
    afterTreatment: { pics: ['🐕', '🥣', '😊'], text: 'Krümel frisst wieder!' },
    thanks: [
      { pics: ['🐕', '😋', '💖'], text: 'Mein Krümel hat wieder Appetit!' },
      { pics: ['🙏', '🪙'], text: 'Danke schön, Frau Doktor! Das ist für dich.' },
    ],
    reward: 10,
    bye: { pics: ['👋', '🐕'], text: 'Tschüss, Krümel! Lass es dir schmecken!' },
  },
  // ---------------------------------------------------------------- Panda-Baby Bao will nicht trinken (F-12)
  {
    id: 'bao',
    call: { pics: ['📞', '🐼', '🍼'], text: 'Hallo, hier ist Jule vom Zoo! Unser Panda-Baby Bao will nicht trinken. Dürfen wir kommen?' },
    owner: ZOO_KEEPER,
    animal: { ...PANDA, name: 'Bao', height: 0.48, mood: 'tired' },
    story: [
      { pics: ['👋', '🐼'], text: 'Hallo, Frau Doktor! Ich komme aus dem Zoo. Das ist unser Panda-Baby Bao.' },
      { pics: ['🐼', '🍼', '❌'], text: 'Bao will seit heute früh nicht trinken.' },
      { pics: ['🐼', '😢'], text: 'Und er sitzt nur traurig in der Ecke.' },
      { clara: true, pics: ['🩺', '🐼'], text: 'Oh, kleiner Bao! Ich schaue ganz vorsichtig nach.' },
    ],
    exam: {
      stethoscope: { pics: ['🩺', '🌀', '❗'], text: 'Im Bauch grummelt und blubbert es!', flinch: true },
      thermometer: { pics: ['🌡️', '✅'], text: '37,8 Grad: kein Fieber.' },
      magnifier: { pics: ['🐾', '✅'], text: 'Fell, Augen und Pfoten: alles gut.' },
      scale: { pics: ['⚖️', '🤏'], text: '4 Kilo: ein bisschen leicht für ein Panda-Baby.' },
    },
    afterExam: { pics: ['🩺', '🌀', '💡'], text: 'Baos Bauch grummelt ganz schön!' },
    diagnosis: {
      question: { pics: ['🐼', '❓'], text: 'Was hat Bao?' },
      options: [
        { id: 'tummy', icon: '🤢', name: 'Bauchweh' },
        { id: 'fever', icon: '🤒', name: 'Fieber', hint: { pics: ['🌡️', '✅'], text: 'Das Thermometer sagt: kein Fieber. Was hat das Stethoskop gehört?' } },
        { id: 'fleas', icon: '🐜', name: 'Flöhe', hint: { pics: ['🔍', '✅'], text: 'Im Fell ist nichts. Hör noch mal auf den Bauch!' } },
      ],
      correct: 'tummy',
      success: { pics: ['🤢', '🐼', '✅'], text: 'Genau! Bao hat Bauchweh. Darum mag er nicht trinken.' },
    },
    tools: ['hotWaterBottle', 'blanket', 'syringe', 'shampoo'],
    treatment: [
      {
        question: { pics: ['🤢', '➡️', '❓'], text: 'Was tut dem Bauch gut?' },
        correct: 'hotWaterBottle',
        success: { pics: ['♨️', '🐼', '✅'], text: 'Eine warme Flasche auf den Bauch. Schön warm!' },
        hints: {
          blanket: { pics: ['🧸', '☝️'], text: 'Kuscheln ist gut, aber erst braucht der Bauch Wärme.' },
          syringe: { pics: ['💉', '🙅'], text: 'Keine Spritze nötig. Der Bauch braucht Wärme.' },
          shampoo: { pics: ['🧴', '🙅'], text: 'Baden hilft nicht gegen Bauchweh.' },
        },
      },
      {
        question: { pics: ['🐼', '😴', '❓'], text: 'Und was braucht Bao jetzt?' },
        correct: 'blanket',
        success: { pics: ['🧸', '💤', '😊'], text: 'Kuscheln und Ruhe. Jetzt trinkt Bao wieder!' },
        effect: { anim: 'Eating', duration: 2, rested: true },
        hints: {
          syringe: { pics: ['💉', '🙅'], text: 'Keine Spritze nötig. Bao ist müde.' },
          shampoo: { pics: ['🧴', '🙅'], text: 'Baden muss Bao jetzt nicht. Er ist müde.' },
        },
      },
    ],
    afterTreatment: { pics: ['🐼', '🍼', '😊'], text: 'Bao trinkt wieder!' },
    thanks: [
      { pics: ['🐼', '🍼', '💖'], text: 'Schau, er trinkt schon wieder! Wie schön!' },
      { pics: ['🙏', '🪙'], text: 'Vielen Dank, Frau Doktor! Das ist vom Zoo für dich.' },
    ],
    reward: 12,
    bye: { pics: ['👋', '🐼'], text: 'Tschüss, kleiner Bao! Gute Besserung!' },
  },

  // ---------------------------------------------------------------- Panda-Mama Mei hat etwas im Auge (F-12)
  {
    id: 'mei',
    call: { pics: ['📞', '🐼', '👁️'], text: 'Hallo, hier ist Jule vom Zoo! Unsere Panda-Mama Mei reibt sich ständig das Auge. Haben Sie Zeit?' },
    owner: ZOO_KEEPER,
    animal: { ...PANDA, name: 'Mei', height: 0.85, mood: 'scratch' },
    story: [
      { pics: ['👋', '🐼'], text: 'Hallo, Frau Doktor! Das ist Mei, Baos Mama.' },
      { pics: ['🐼', '👁️', '😣'], text: 'Mei reibt sich die ganze Zeit das Auge.' },
      { pics: ['👁️', '💧'], text: 'Und es tränt ganz doll.' },
      { clara: true, pics: ['🔍', '🐼'], text: 'Arme Mei! Ich schaue mir das Auge an.' },
    ],
    exam: {
      stethoscope: { pics: ['💓', '✅'], text: 'Herz und Atmung: alles gut.' },
      thermometer: { pics: ['🌡️', '✅'], text: '38 Grad: kein Fieber.' },
      magnifier: { pics: ['👁️', '🌾', '❗'], text: 'Im Auge steckt ein kleiner Grashalm!', flinch: true },
      scale: { pics: ['⚖️', '✅'], text: '90 Kilo: genau richtig für eine Panda-Mama.' },
    },
    afterExam: { pics: ['🔍', '👁️', '💡'], text: 'Ich habe etwas in Meis Auge gefunden!' },
    diagnosis: {
      question: { pics: ['🐼', '❓'], text: 'Was hat Mei?' },
      options: [
        { id: 'thorn', icon: '🌵', name: 'Dorn in der Pfote', hint: { pics: ['🐾', '✅'], text: 'Die Pfoten sind in Ordnung. Was hat die Lupe im Auge gesehen?' } },
        { id: 'eye', icon: '👁️', name: 'Etwas im Auge' },
        { id: 'tummy', icon: '🤢', name: 'Bauchweh', hint: { pics: ['🩺', '✅'], text: 'Der Bauch ist ruhig. Mei reibt sich doch das Auge!' } },
      ],
      correct: 'eye',
      success: { pics: ['👁️', '🌾', '✅'], text: 'Genau! Ein Grashalm ist im Auge.' },
    },
    tools: ['water', 'tweezers', 'plaster', 'bamboo'],
    treatment: [
      {
        question: { pics: ['👁️', '🌾', '❓'], text: 'Wie bekommst du den Grashalm aus dem Auge?' },
        correct: 'water',
        success: { pics: ['💧', '👁️', '✅'], text: 'Mit Wasser ausgespült. Der Halm ist raus!' },
        effect: { flinch: true },
        hints: {
          tweezers: { pics: ['🙅', '👁️'], text: 'Mit der Pinzette ans Auge ist zu gefährlich. Lieber ganz sanft ausspülen.' },
          plaster: { pics: ['🩹', '🙅'], text: 'Ein Pflaster kommt nicht aufs Auge.' },
          bamboo: { pics: ['🎋', '☝️'], text: 'Bambus gibt es gleich! Erst muss das Auge sauber werden.' },
        },
      },
      {
        question: { pics: ['🐼', '😊', '❓'], text: 'Was bekommt Mei zur Belohnung?' },
        correct: 'bamboo',
        success: { pics: ['🎋', '🐼', '😋'], text: 'Bambus, mmh! Das ist Meis Lieblingsessen.' },
        effect: { anim: 'Eating', duration: 2 },
        hints: {
          tweezers: { pics: ['🙅'], text: 'Die Pinzette braucht Mei nicht mehr.' },
          plaster: { pics: ['🩹', '🙅'], text: 'Mei hat keine Wunde. Was isst ein Panda am liebsten?' },
        },
      },
    ],
    afterTreatment: { pics: ['🐼', '👁️', '😊'], text: 'Meis Auge ist wieder klar!' },
    thanks: [
      { pics: ['🐼', '🎋', '💖'], text: 'Mei reibt sich gar nicht mehr. Danke!' },
      { pics: ['🙏', '🪙'], text: 'Das ist vom Zoo für dich, Frau Doktor.' },
    ],
    reward: 12,
    bye: { pics: ['👋', '🐼'], text: 'Tschüss, Mei! Grüß mir Bao!' },
  },
];

/** Welcher Fall heute dran ist: jeden Tag ein anderer, der Reihe nach. */
export function caseForDay(day) {
  return CASES[(Math.max(1, day) - 1) % CASES.length];
}

/** Der Anruf am Nachmittag (F-11): der nächste Fall in der Reihe, also nie derselbe wie morgens. */
export function phoneCaseForDay(day) {
  return CASES[Math.max(1, day) % CASES.length];
}
