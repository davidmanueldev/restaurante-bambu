import {UserInfo} from "@/models/UserInfo";

export const REWARDS_CATALOG = [
  { id: 1, name: 'Bebida 500ml', points: 100, image: '/sallad1.png' },
  { id: 2, name: 'Guarnición Extra', points: 200, image: '/sallad2.png' },
  { id: 3, name: 'Postre Especial', points: 350, image: '/pizza.png' },
  { id: 4, name: 'Plato 1 Carne Gratis', points: 800, image: '/carne.png' },
];

export function calculateOrderTotal(cartProducts) {
  const products = Array.isArray(cartProducts)
    ? cartProducts
    : Object.values(cartProducts || {});

  return products.reduce((sum, p) => {
    let price = Number(p?.basePrice || 0);
    if (p?.size?.price) price += Number(p.size.price);
    if (Array.isArray(p?.extras)) {
      for (const extra of p.extras) {
        price += Number(extra?.price || 0);
      }
    }
    const qty = Number(p?.quantity || 1);
    return sum + price * qty;
  }, 0);
}

/**
 * Otorga 1 punto por cada Bs 1 consumido al cliente.
 */
export async function awardPointsForOrder(userEmail, totalAmount) {
  if (!userEmail) return 0;
  const pointsToAdd = Math.max(0, Math.floor(Number(totalAmount || 0)));
  if (pointsToAdd <= 0) return 0;

  await UserInfo.findOneAndUpdate(
    { email: userEmail },
    { $inc: { points: pointsToAdd } },
    { upsert: true, new: true }
  );
  return pointsToAdd;
}
