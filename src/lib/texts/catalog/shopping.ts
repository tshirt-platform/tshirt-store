import { buying } from "./buying"
import { cart } from "./cart"
import { checkout } from "./checkout"
import { errors } from "./errors"
import { groupOrder } from "./group"
import { orders } from "./orders"
import { shop } from "./shop"
import { transfer } from "./transfer"
import { words } from "./words"

/** From the list of products to the order that arrived */
export const shopping = [...shop, ...buying, ...groupOrder, ...cart, ...checkout, ...transfer, ...orders, ...words, ...errors] as const
