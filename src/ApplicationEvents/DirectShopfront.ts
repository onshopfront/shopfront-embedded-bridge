import { SaleAddCustomer } from "../Events/DirectEvents/SaleAddCustomer.js";
import { SaleAddPayment } from "../Events/DirectEvents/SaleAddPayment.js";
import { SaleAddProduct } from "../Events/DirectEvents/SaleAddProduct.js";
import { SaleCancelPayment } from "../Events/DirectEvents/SaleCancelPayment.js";
import { SaleChangeQuantity } from "../Events/DirectEvents/SaleChangeQuantity.js";
import { SaleClear } from "../Events/DirectEvents/SaleClear.js";
import { SaleDeclinePayment } from "../Events/DirectEvents/SaleDeclinePayment.js";
import { SaleRemoveCustomer } from "../Events/DirectEvents/SaleRemoveCustomer.js";
import { SaleRemoveProduct } from "../Events/DirectEvents/SaleRemoveProduct.js";
import { SaleReversePayment } from "../Events/DirectEvents/SaleReversePayment.js";
import { SaleUpdateProducts } from "../Events/DirectEvents/SaleUpdateProducts.js";
import type { SaleEventPayment, SaleEventProduct } from "../Events/DirectEvents/types/SaleEventData.js";
import type { MaybePromise } from "../Utilities/MiscTypes.js";
import type { ListenableFromShopfrontEvent } from "./ToShopfront.js";

export interface SaleAddProductEvent {
    product: SaleEventProduct;
    indexAddress: Array<number>;
}

export interface SaleRemoveProductEvent {
    indexAddress: Array<number>;
}

export interface SaleChangeQuantityEvent {
    indexAddress: Array<number>;
    amount: number;
    absolute: boolean;
}

export interface SaleUpdateProductsEvent {
    products: Array<SaleEventProduct>;
}

export interface SaleAddCustomerEvent {
    customer: {
        uuid: string;
    };
}

export interface SaleAddPaymentEvent {
    payment: SaleEventPayment;
}

export interface SaleReversePaymentEvent {
    payment: SaleEventPayment;
    index: number | null; // The position of the reversed payment in the sale, `null` if unmatched
}

export interface SaleCancelPaymentEvent {
    payment: SaleEventPayment;
}

export interface SaleDeclinePaymentEvent {
    payment: SaleEventPayment;
}

export interface DirectShopfrontEventData {
    SALE_ADD_PRODUCT: SaleAddProductEvent;
    SALE_REMOVE_PRODUCT: SaleRemoveProductEvent;
    SALE_CHANGE_QUANTITY: SaleChangeQuantityEvent;
    SALE_UPDATE_PRODUCTS: SaleUpdateProductsEvent;
    SALE_ADD_CUSTOMER: SaleAddCustomerEvent;
    SALE_REMOVE_CUSTOMER: undefined;
    SALE_CLEAR: undefined;
    SALE_ADD_PAYMENT: SaleAddPaymentEvent;
    SALE_REVERSE_PAYMENT: SaleReversePaymentEvent;
    SALE_CANCEL_PAYMENT: SaleCancelPaymentEvent;
    SALE_DECLINE_PAYMENT: SaleDeclinePaymentEvent;
}

export interface DirectShopfrontCallbacks {
    SALE_ADD_PRODUCT: (event: DirectShopfrontEventData["SALE_ADD_PRODUCT"]) => MaybePromise<void>;
    SALE_REMOVE_PRODUCT: (event: DirectShopfrontEventData["SALE_REMOVE_PRODUCT"]) => MaybePromise<void>;
    SALE_CHANGE_QUANTITY: (event: DirectShopfrontEventData["SALE_CHANGE_QUANTITY"]) => MaybePromise<void>;
    SALE_UPDATE_PRODUCTS: (event: DirectShopfrontEventData["SALE_UPDATE_PRODUCTS"]) => MaybePromise<void>;
    SALE_ADD_CUSTOMER: (event: DirectShopfrontEventData["SALE_ADD_CUSTOMER"]) => MaybePromise<void>;
    SALE_REMOVE_CUSTOMER: () => MaybePromise<void>;
    SALE_CLEAR: () => MaybePromise<void>;
    SALE_ADD_PAYMENT: (event: DirectShopfrontEventData["SALE_ADD_PAYMENT"]) => MaybePromise<void>;
    SALE_REVERSE_PAYMENT: (event: DirectShopfrontEventData["SALE_REVERSE_PAYMENT"]) => MaybePromise<void>;
    SALE_CANCEL_PAYMENT: (event: DirectShopfrontEventData["SALE_CANCEL_PAYMENT"]) => MaybePromise<void>;
    SALE_DECLINE_PAYMENT: (event: DirectShopfrontEventData["SALE_DECLINE_PAYMENT"]) => MaybePromise<void>;
}

export interface DirectShopfront {
    SALE_ADD_PRODUCT: SaleAddProduct;
    SALE_REMOVE_PRODUCT: SaleRemoveProduct;
    SALE_CHANGE_QUANTITY: SaleChangeQuantity;
    SALE_UPDATE_PRODUCTS: SaleUpdateProducts;
    SALE_ADD_CUSTOMER: SaleAddCustomer;
    SALE_REMOVE_CUSTOMER: SaleRemoveCustomer;
    SALE_CLEAR: SaleClear;
    SALE_ADD_PAYMENT: SaleAddPayment;
    SALE_REVERSE_PAYMENT: SaleReversePayment;
    SALE_CANCEL_PAYMENT: SaleCancelPayment;
    SALE_DECLINE_PAYMENT: SaleDeclinePayment;
}

export type DirectShopfrontEvent = keyof DirectShopfront;

export const directShopfrontEvents: Array<DirectShopfrontEvent> = [
    "SALE_ADD_PRODUCT",
    "SALE_REMOVE_PRODUCT",
    "SALE_UPDATE_PRODUCTS",
    "SALE_CHANGE_QUANTITY",
    "SALE_ADD_CUSTOMER",
    "SALE_REMOVE_CUSTOMER",
    "SALE_CLEAR",
    "SALE_ADD_PAYMENT",
    "SALE_REVERSE_PAYMENT",
    "SALE_CANCEL_PAYMENT",
    "SALE_DECLINE_PAYMENT",
] as const;

/**
 * Checks whether the event is a direct Shopfront event
 */
export const isDirectShopfrontEvent = (
    event: DirectShopfrontEvent | ListenableFromShopfrontEvent
): event is DirectShopfrontEvent => {
    return directShopfrontEvents.includes(event as DirectShopfrontEvent);
};
