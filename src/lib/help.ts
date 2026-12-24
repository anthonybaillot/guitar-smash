// All help text, kept in one place so that every control has some (ADR-0013).
import type { Role } from "./music/theory";

export type TourTarget =
  "board" | "arrows" | "name" | "chords" | "view" | "help";
export interface TourStep {
  target: TourTarget;
  title: string;
  text: string;
  /** Show the key to colours and shapes. */
  legend?: true;
}

export const TOUR: TourStep[] = [
  {
    target: "board",
    title: "The neck of your guitar",
    text: "The low E string is at the bottom, as you look down at your guitar. Bright notes are the position to play. Faded ones are the rest of the key.",
    legend: true,
  },
  {
    target: "arrows",
    title: "Move along the neck",
    text: "The arrows either side step to the next or previous position, so you can join positions up.",
  },
  {
    target: "name",
    title: "What you are looking at",
    text: "This shows the mode or scale. Tap it to change the key, mode or scale.",
  },
  {
    target: "chords",
    title: "Chords and arpeggios",
    text: "See the chords in the key, as arpeggios or as shapes to play.",
  },
  {
    target: "view",
    title: "Make it yours",
    text: "Change labels and colours, show the whole neck, or switch to a left-handed guitar.",
  },
  {
    target: "help",
    title: "Help is always here",
    text: "Tap ? to replay this tour, check what the colours mean, or look up a word. Each panel also has its own information: tap About these.",
  },
];

/** The last step when the header is hidden, on a phone held sideways. */
export const HELP_IN_VIEW: TourStep = {
  target: "view",
  title: "Help is always here",
  text: "Help is at the top of View: replay this tour, check what the colours mean, or look up a word. Each panel also has its own information: tap About these.",
};

export const LEGEND: { role: Role | null; text: string }[] = [
  { role: "root", text: "Root: the note the scale or chord is named after" },
  { role: "third", text: "3rd" },
  { role: "fifth", text: "5th" },
  { role: "seventh", text: "7th, in 7th chords" },
  { role: null, text: "Faded: in the key, but outside this position" },
];

export const GLOSSARY: { term: string; meaning: string }[] = [
  {
    term: "Mode",
    meaning:
      "A scale that starts on a different note of the same key, such as E Aeolian in G major.",
  },
  {
    term: "Position",
    meaning:
      "A group of notes you can play without moving your hand far. Modes have three per string.",
  },
  {
    term: "Interval",
    meaning: "How far a note is from the root. ♭3 is a minor 3rd.",
  },
  { term: "Arpeggio", meaning: "The notes of a chord played one at a time." },
  {
    term: "7th chord",
    meaning:
      "A chord with a fourth note added, seven notes up the scale from the root.",
  },
  {
    term: "Cents",
    meaning:
      "Hundredths of a semitone. The tuner shows how many cents a string is flat (too low) or sharp (too high).",
  },
];

/** A short note for each group of controls, by panel. */
export const NOTES = {
  scale: {
    pickers:
      'Pick the key you are playing in. "Full scale" gives the seven modes. Pentatonic and blues scales have five positions each.',
    mode: "Each mode starts on a different note of the key, so it sits at a different place on the neck. The fret is where its position starts on the low E string.",
    position:
      "Each position has two notes per string, joining up with the next one along the neck. Blues scales add their extra note.",
    keep: "Keep the key to move along the neck. Keep the root to stay in one place and see which notes each mode changes.",
    place: "Most positions can be played in two places, 12 frets apart.",
  },
  chords: {
    chord:
      'The chords made from the notes of this key. Pick one to see it, or "No chord" to go back to the scale.',
    play: "Arpeggio: the chord's notes one at a time. Chord shape: notes to play together, with × on strings you leave out.",
    notes: "Three-note chords, or 7th chords, which add a fourth note.",
    shape:
      "Other places to play this chord, named by the string and fret of its lowest note.",
    fingering:
      'Compact keeps your hand in one place. "Follow the scale" picks the chord\'s notes out of the position you are learning.',
    order: "Numbers show which note to play next, from lowest to highest.",
  },
  view: {
    help: "Replay the tour, check what the colours mean, or look up a word.",
    highlight:
      "Mark the scale's root, 3rd and 5th with colours and shapes. Turn them off to test yourself.",
    labels:
      "Show note names, intervals from the root (1, ♭3, 5…), or nothing at all.",
    show: "Choose how much of the neck to show, from one position to every note.",
    guitar:
      "Left-handed puts the nut on the right. It is remembered on this device, and not included in links you share.",
    share: "Copies a link that opens exactly what you can see now.",
  },
  listen: {
    microphone:
      "Play through your amp and the notes you play light up on the neck. A bright ring is where the note is in this position, and fainter rings are other places to play it. Grey notes are outside the scale. Works best with one note at a time and the device near the amp.",
    tuner:
      "Play one open string at a time and let it ring. Tighten the string if it is flat, and loosen it if it is sharp, until it says in tune.",
  },
} as const;

export const TIPS = {
  chord: (chord: string) =>
    `Choose Chord shape to see ${chord} as a chord to strum.`,
  shape: () =>
    "× marks a string not to play. Shape lists other places to play this chord.",
  listen: () =>
    "Play a note. A bright ring shows where it is in this position. Tap Stop to turn the microphone off.",
} as const;
export type Tip = keyof typeof TIPS;

// What this device has already seen. Kept out of links, like left-handedness.
const SEEN_KEY = "guitar-smash:help";
export interface Seen {
  welcomed: boolean;
  tips: Tip[];
}

export function readSeen(): Seen {
  try {
    const saved = JSON.parse(localStorage.getItem(SEEN_KEY) ?? "{}");
    const tips = Array.isArray(saved.tips)
      ? saved.tips.filter((t: string) => t in TIPS)
      : [];
    return { welcomed: saved.welcomed === true, tips };
  } catch {
    return { welcomed: false, tips: [] };
  }
}

export function saveSeen(seen: Seen): void {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    // Storage can be blocked. Help will just be offered again.
  }
}
