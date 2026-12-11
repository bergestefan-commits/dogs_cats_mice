import { EXTRAS } from './extras.js';
import { FURNITURE } from './furniture.js';

// Was es im Dorfladen gibt (F-15, F-16). Preise in Münzen; ein Fall bringt 10.
// once = gibt es nur einmal (Kleidung, Möbel); sonst zählt der Vorrat hoch.

export const SHOP_CATEGORIES = [
  { id: 'food', icon: '🦴', name: 'Futter' },
  { id: 'toys', icon: '🎾', name: 'Spielzeug' },
  { id: 'medicine', icon: '💊', name: 'Medizin' },
  { id: 'clothes', icon: '👗', name: 'Kleidung' },
  { id: 'furniture', icon: '🛋️', name: 'Möbel' },
];

export const SHOP_ITEMS = [
  { id: 'dogfood', cat: 'food', icon: '🥫', name: 'Hundefutter', price: 3 },
  { id: 'treats', cat: 'food', icon: '🦴', name: 'Leckerli', price: 2 },
  { id: 'catfood', cat: 'food', icon: '🐟', name: 'Katzenfutter', price: 3 },
  { id: 'carrots', cat: 'food', icon: '🥕', name: 'Möhren', price: 2 },
  { id: 'ball', cat: 'toys', icon: '🎾', name: 'Ball', price: 4 },
  { id: 'duck', cat: 'toys', icon: '🦆', name: 'Quietsche-Ente', price: 5 },
  { id: 'frisbee', cat: 'toys', icon: '🥏', name: 'Frisbee', price: 6 },
  { id: 'yarn', cat: 'toys', icon: '🧶', name: 'Wollknäuel', price: 3 },
  { id: 'plaster', cat: 'medicine', icon: '🩹', name: 'Pflaster', price: 2 },
  { id: 'ointment', cat: 'medicine', icon: '🧴', name: 'Salbe', price: 4 },
  { id: 'pills', cat: 'medicine', icon: '💊', name: 'Tabletten', price: 5 },
  { id: 'syringe', cat: 'medicine', icon: '💉', name: 'Impfung', price: 8 },
  ...EXTRAS.map((e) => ({ ...e, cat: 'clothes', once: true })),
  ...FURNITURE.map((f) => ({ id: f.id, icon: f.icon, name: f.name, price: f.price, cat: 'furniture', once: true })),
];
