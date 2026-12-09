"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentSession } from "@/lib/auth/session";
import { parseCartItemId, parseCartProductId } from "./validate";
import {
  addProductForUser,
  CartError,
  getCartForUser,
  removeItemForUser,
  setQuantityForUser,
  type CartView,
} from "./service";

export type CartActionResult = { ok: true } | { ok: false; error: string };

const NOT_LOGGED_IN: CartActionResult = { ok: false, error: "Musisz się zalogować, aby zarządzać koszykiem." };
const INVALID_INPUT = (msg: string): CartActionResult => ({ ok: false, error: msg });

/**
 * Jedyne miejsce w aplikacji, które ustala WŁAŚCICIELA koszyka: identyfikator
 * pochodzi WYŁĄCZNIE z sesji odczytanej po stronie serwera
 * (getCurrentSession -> session.user.id). Argumenty funkcji NIGDY nie
 * zawierają userId — klient nie ma jak go podstawić.
 */

export async function getMyCart(): Promise<CartView> {
  const session = await getCurrentSession();
  if (!session) return { items: [], totalGrosze: 0 };
  return getCartForUser(prisma, session.user.id);
}

export async function addProduct(rawProductId: unknown): Promise<CartActionResult> {
  const session = await getCurrentSession();
  if (!session) return NOT_LOGGED_IN;

  const productId = parseCartProductId(rawProductId);
  if (productId === null) return INVALID_INPUT("Nieprawidłowy identyfikator produktu.");

  try {
    await addProductForUser(prisma, session.user.id, productId);
  } catch (error) {
    if (error instanceof CartError) return { ok: false, error: error.message };
    throw error;
  }

  revalidatePath("/basket");
  return { ok: true };
}

export async function setQuantity(rawItemId: unknown, rawQuantity: unknown): Promise<CartActionResult> {
  const session = await getCurrentSession();
  if (!session) return NOT_LOGGED_IN;

  const itemId = parseCartItemId(rawItemId);
  if (itemId === null) return INVALID_INPUT("Nieprawidłowy identyfikator pozycji koszyka.");

  const quantity = typeof rawQuantity === "number" ? rawQuantity : Number(rawQuantity);

  try {
    await setQuantityForUser(prisma, session.user.id, itemId, quantity);
  } catch (error) {
    if (error instanceof CartError) return { ok: false, error: error.message };
    throw error;
  }

  revalidatePath("/basket");
  return { ok: true };
}

export async function removeItem(rawItemId: unknown): Promise<CartActionResult> {
  const session = await getCurrentSession();
  if (!session) return NOT_LOGGED_IN;

  const itemId = parseCartItemId(rawItemId);
  if (itemId === null) return INVALID_INPUT("Nieprawidłowy identyfikator pozycji koszyka.");

  try {
    await removeItemForUser(prisma, session.user.id, itemId);
  } catch (error) {
    if (error instanceof CartError) return { ok: false, error: error.message };
    throw error;
  }

  revalidatePath("/basket");
  return { ok: true };
}
