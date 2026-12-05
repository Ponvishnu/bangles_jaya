export type CartItem = { slug: string; name: string; price: number; image: string; quantity: number; customization?: Record<string,string> };
export const CART_KEY='jaya-cart';
