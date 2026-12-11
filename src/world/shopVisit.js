import { Person } from './clara.js';
import { DEFAULT_LOOK, tintFor } from './look.js';
import { showShop, isShopOpen } from '../ui/shop.js';
import { getCoins, spendCoins } from '../ui/coins.js';
import { SHOP_CATEGORIES, SHOP_ITEMS } from './items.js';
import { game, save } from '../core/save.js';
import { arrangeFurniture } from './furniture.js';

// Besuch im Dorfladen (F-15): Frau Lind steht hinter der Theke. Antippen: Clara geht hin,
// das Ladenmenü öffnet sich. Gekauftes landet im Spielstand (game.inventory).

const KEEPER_LOOK = { ...DEFAULT_LOOK, outfit: 'Casual', hair: '#3a2e2c', skin: '#c98d66', top: '#9fd3b8', bottom: '#9fb6d6', shoes: '#f2b49a' };

export class ShopVisit {
  constructor({ scene, shop, clara, nav, home }) {
    Object.assign(this, { shop, clara, nav, home });
    this.keeper = new Person(scene, shop.spots.keeper, { key: 'Clara_Casual', height: 1.32, tint: tintFor(KEEPER_LOOK) });
    this.keeper.lookAt(shop.spots.customer);
    this.busy = false;
  }

  get isOpen() {
    return isShopOpen();
  }

  /** Tippen auf Stand oder Frau Lind? */
  tap(point, raycaster) {
    if (this.busy) return true;
    const hit =
      raycaster.intersectObject(this.shop.group, true).length > 0 ||
      raycaster.intersectObject(this.keeper.root, true).length > 0 ||
      point.distanceTo(this.shop.spots.customer) < 0.6;
    if (!hit) return false;
    this.visit();
    return true;
  }

  visit() {
    this.busy = true;
    const open = () => {
      this.clara.lookAt(this.keeper.position);
      this.keeper.lookAt(this.clara.position);
      // F-21: Frau Lind begrüßt Clara und gestikuliert dabei kurz
      this.keeper.setIdle('talk');
      clearTimeout(this.talkTimer);
      this.talkTimer = setTimeout(() => this.keeper.setIdle('idle'), 3000);
      showShop({
        categories: SHOP_CATEGORIES,
        items: SHOP_ITEMS,
        coins: getCoins,
        owned: (id) => (game.owned.includes(id) ? 1 : (game.inventory[id] ?? 0)),
        greeting: 'Hallo Frau Doktor! Was darf es sein?',
        onBuy: (item) => {
          if (!spendCoins(item.price)) return false;
          if (item.once) {
            game.owned.push(item.id);
            if (item.cat === 'furniture') arrangeFurniture(this.home);
            // Neue Kleidung gleich anziehen, damit man sie sieht
            if (item.cat === 'clothes' && game.look) {
              game.look.extras = [...new Set([...(game.look.extras ?? []), item.id])];
              this.clara.applyLook({ ...this.clara.look, extras: game.look.extras });
            }
          } else {
            game.inventory[item.id] = (game.inventory[item.id] ?? 0) + 1;
          }
          save();
          this.keeper.act('interact'); // reicht die Ware über den Tresen
          return true;
        },
        onClose: () => (this.busy = false),
      });
    };
    const path = this.nav.findPath(this.clara.position, this.shop.spots.customer);
    if (path) this.clara.walkPath(path, open);
    else open();
  }

  update(dt) {
    this.keeper.update(dt);
  }
}
