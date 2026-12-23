import { BaseCurrentSale } from "../../../APIs/Sale/BaseCurrentSale.js";
import { ProductNotExistsError, SaleCancelledError, SaleNotCancellableError } from "../../../APIs/Sale/Exceptions.js";
import {
    SaleCustomer,
    SalePayment,
    SalePaymentStatus,
    SaleProduct,
    type ShopfrontSaleState,
} from "../../../APIs/Sale/index.js";
import type {
    DirectShopfrontEvent,
    DirectShopfrontEventData,
} from "../../../ApplicationEvents/DirectShopfront.js";
import { type SaleEventPayment, type SaleEventProduct } from "../../../Events/DirectEvents/types/SaleEventData.js";
import UUID from "../../../Utilities/UUID.js";
import { MockApplication } from "../../MockApplication.js";

const emptySaleState: ShopfrontSaleState = {
    internalId: "",
    register  : undefined,
    products  : [],
    customer  : false,
    payments  : [],
    notes     : {
        sale    : "",
        internal: "",
    },
    totals: {
        sale    : 0,
        paid    : 0,
        savings : 0,
        discount: 0,
    },
    linkedTo      : "",
    orderReference: "",
    refundReason  : "",
    priceSet      : null,
    metaData      : {},
    isCancellable : true,
};

export class MockCurrentSale extends BaseCurrentSale {
    // The payments passed to `addPayment`, mapped to their clones in the sale
    protected addedPayments = new WeakMap<SalePayment, SalePayment>();

    constructor(application: MockApplication, saleState?: ShopfrontSaleState) {
        super(application, saleState ?? {
            ...emptySaleState,
            internalId: UUID.generate(),
        });
    }

    /**
     * Fires the event trigger
     */
    protected async triggerEvent<Event extends DirectShopfrontEvent>(
        event: Event,
        data: DirectShopfrontEventData[Event]
    ): Promise<void> {
        if(this.application instanceof MockApplication) {
            switch(event) {
                case "SALE_ADD_PRODUCT":
                    await this.application.fireEvent(
                        "SALE_ADD_PRODUCT",
                        data as DirectShopfrontEventData["SALE_ADD_PRODUCT"]
                    );

                    break;
                case "SALE_REMOVE_PRODUCT":
                    await this.application.fireEvent(
                        "SALE_REMOVE_PRODUCT",
                        data as DirectShopfrontEventData["SALE_REMOVE_PRODUCT"]
                    );

                    break;
                case "SALE_CHANGE_QUANTITY":
                    await this.application.fireEvent(
                        "SALE_CHANGE_QUANTITY",
                        data as DirectShopfrontEventData["SALE_CHANGE_QUANTITY"]
                    );

                    break;
                case "SALE_UPDATE_PRODUCTS":
                    await this.application.fireEvent(
                        "SALE_UPDATE_PRODUCTS",
                        data as DirectShopfrontEventData["SALE_UPDATE_PRODUCTS"]
                    );

                    break;
                case "SALE_ADD_CUSTOMER":
                    await this.application.fireEvent(
                        "SALE_ADD_CUSTOMER",
                        data as DirectShopfrontEventData["SALE_ADD_CUSTOMER"]
                    );

                    break;
                case "SALE_REMOVE_CUSTOMER":
                    await this.application.fireEvent("SALE_REMOVE_CUSTOMER");

                    break;
                case "SALE_CLEAR":
                    await this.application.fireEvent("SALE_CLEAR");

                    break;
                case "SALE_ADD_PAYMENT":
                    await this.application.fireEvent(
                        "SALE_ADD_PAYMENT",
                        data as DirectShopfrontEventData["SALE_ADD_PAYMENT"]
                    );

                    break;
                case "SALE_REVERSE_PAYMENT":
                    await this.application.fireEvent(
                        "SALE_REVERSE_PAYMENT",
                        data as DirectShopfrontEventData["SALE_REVERSE_PAYMENT"]
                    );

                    break;
                case "SALE_CANCEL_PAYMENT":
                    await this.application.fireEvent(
                        "SALE_CANCEL_PAYMENT",
                        data as DirectShopfrontEventData["SALE_CANCEL_PAYMENT"]
                    );

                    break;
                case "SALE_DECLINE_PAYMENT":
                    await this.application.fireEvent(
                        "SALE_DECLINE_PAYMENT",
                        data as DirectShopfrontEventData["SALE_DECLINE_PAYMENT"]
                    );

                    break;
            }
        } else {
            throw new Error("Manually firing events is only supported in the `MockApplication`");
        }
    }

    /**
     * Check if the sale has already been cancelled, if it has, throw a SaleCancelledError.
     */
    protected checkIfCancelled(): void {
        if(this.cancelled) {
            throw new SaleCancelledError();
        }
    }

    /**
     * @inheritDoc
     */
    public async refreshSale(): Promise<void> {
        /* Do nothing */
    }

    /**
     * @inheritDoc
     */
    public async cancelSale(): Promise<void> {
        if(!this.sale.isCancellable) {
            throw new SaleNotCancellableError();
        }

        await this.clearSale();

        this.cancelled = true;
    }

    /**
     * Round the price to the specified decimal place
     */
    protected roundNumber(price: number, precision = 2): number {
        const multiplier = Math.pow(10, precision);

        return Math.round(price * multiplier) / multiplier;
    }

    /**
     * Updates the sale total by adding the specified `amount`
     */
    protected updateSaleTotal(amount: number): void {
        this.sale.totals.sale += amount;
        this.sale.totals.sale = this.roundNumber(this.sale.totals.sale);
    };

    /**
     * Updates the paid total by adding the specified `amount`
     */
    protected updatePaidTotal(amount: number): void {
        this.sale.totals.paid += amount;
        this.sale.totals.paid = this.roundNumber(this.sale.totals.paid);
    };

    /**
     * Updates the sale total when a product's price is changed
     */
    protected handleSaleProductPriceChange(index: number, currentPrice: number, newPrice: number): void {
        // Editing the property directly to avoid triggering the `wasPriceModified` flag
        this.products[index]["price"] = newPrice;

        const difference = newPrice - currentPrice;

        this.updateSaleTotal(difference);
    };

    /**
     * @inheritDoc
     */
    public async addProduct(product: SaleProduct): Promise<void> {
        this.checkIfCancelled();

        // Check if product already exists in the sale
        try {
            // If it does, update it
            const index = this.getIndexOfProduct(product);

            // TODO: Does not currently support not consolidating
            // If a product is added again with a different price, the new price is ignored
            // This behaviour was taken from the `addProductToSale` function in the POS

            const currentPrice = this.products[index].getPrice() || 0;

            const currentRate = currentPrice / this.products[index].getQuantity();

            // Editing the property directly to avoid triggering the `wasQuantityModified` flag
            this.products[index]["quantity"] += product.getQuantity();

            const newPrice = this.roundNumber(currentRate * this.products[index].getQuantity());

            this.handleSaleProductPriceChange(index, currentPrice, newPrice);

            await this.triggerEvent("SALE_UPDATE_PRODUCTS", { products: [] });

            return;
        } catch(e) {
            // We want to throw the error unless it's because the product isn't in the sale
            if(!(e instanceof ProductNotExistsError)) {
                throw e;
            }
        }

        product["indexAddress"] = this.products.length === 0 ? [ 0 ] : [ this.products.length ];
        product["edited"] = false;

        this.products.push(this.cloneProduct(product));

        this.updateSaleTotal(product.getPrice() || 0);

        await this.triggerEvent("SALE_ADD_PRODUCT", {
            product     : this.generateSaleEventProduct(product),
            indexAddress: product.getIndexAddress(),
        });

        await this.triggerEvent("SALE_UPDATE_PRODUCTS", {
            products: [ this.generateSaleEventProduct(product) ],
        });
    }

    /**
     * @inheritDoc
     */
    public async removeProduct(product: SaleProduct): Promise<void> {
        this.checkIfCancelled();

        if(this.products.length === 1 && this.sale.totals.paid !== 0) {
            throw new Error(
                "Cannot remove the last product from the sale if the sale contains an outstanding balance"
            );
        }

        const index = this.getIndexOfProduct(product);

        this.products.splice(index, 1);

        this.updateSaleTotal((product.getPrice() || 0) * -1);

        // Reshuffle the index addresses
        for(let i = 0, l = this.products.length; i < l; i++) {
            this.products[i]["indexAddress"] = [ i ];
        }

        await this.triggerEvent("SALE_REMOVE_PRODUCT", {
            indexAddress: product.getIndexAddress(),
        });

        if(this.products.length === 0) {
            await this.clearSale();
        }
    }

    /**
     * @inheritDoc
     */
    public async addPayment(payment: SalePayment): Promise<void> {
        this.checkIfCancelled();

        const added = this.clonePayment(payment);

        this.payments.push(added);
        this.addedPayments.set(payment, added);

        if(payment.getStatus() === "cancelled" || payment.getStatus() === "failed") {
            // No need to update any of the totals
            await this.triggerUnsuccessfulPaymentEvent(payment);

            return;
        }

        this.updatePaidTotal(payment.getAmount() - (payment.getCashout() || 0));

        const paidSale = this.sale;

        try {
            await this.triggerEvent("SALE_ADD_PAYMENT", {
                payment: this.generateSaleEventPayment(payment),
            });
        } finally {
            // A failing listener shouldn't stop the sale from completing
            const remaining = this.roundNumber(paidSale.totals.sale - paidSale.totals.paid);

            // The listener may have already started a new sale
            if(this.sale === paidSale && remaining <= 0) {
                await this.clearSale();
            }
        }
    }

    /**
     * @inheritDoc
     */
    public async reversePayment(payment: SalePayment): Promise<void> {
        this.checkIfCancelled();

        // Should not be reverse-able past 0
        if(this.sale.totals.paid - payment.getAmount() < 0) {
            throw new Error("The paid total cannot be less than 0");
        }

        const index = this.getIndexOfPayment(payment);
        const reversed = this.clonePayment(payment, true);

        this.payments.push(reversed);

        if(payment.getStatus() === "cancelled" || payment.getStatus() === "failed") {
            // No need to update any of the totals
            await this.triggerUnsuccessfulPaymentEvent(reversed, true);

            return;
        }

        this.updatePaidTotal(reversed.getAmount());

        await this.triggerEvent("SALE_REVERSE_PAYMENT", {
            payment: this.generateSaleEventPayment(reversed, true),
            index,
        });
    }

    /**
     * @inheritDoc
     */
    public async addCustomer(customer: SaleCustomer): Promise<void> {
        this.checkIfCancelled();

        this.customer = customer;

        await this.triggerEvent("SALE_ADD_CUSTOMER", {
            customer: {
                uuid: customer.getId(),
            },
        });
    }

    /**
     * @inheritDoc
     */
    public async removeCustomer(): Promise<void> {
        this.checkIfCancelled();

        this.customer = null;

        await this.triggerEvent("SALE_REMOVE_CUSTOMER", undefined);
    }

    /**
     * @inheritDoc
     */
    public async setExternalNote(note: string, append?: boolean): Promise<void> {
        this.checkIfCancelled();

        let toSet;

        if(append) {
            toSet = `${this.sale.notes.sale}${note}`;
        } else {
            toSet = note;
        }

        this.sale.notes.sale = toSet;
    }

    /**
     * @inheritDoc
     */
    public async setInternalNote(note: string, append?: boolean): Promise<void> {
        this.checkIfCancelled();

        let toSet;

        if(append) {
            toSet = `${this.sale.notes.internal}${note}`;
        } else {
            toSet = note;
        }

        this.sale.notes.internal = toSet;
    }

    /**
     * @inheritDoc
     */
    public async setOrderReference(reference: string): Promise<void> {
        this.checkIfCancelled();

        this.sale.orderReference = reference;
    }

    /**
     * @inheritDoc
     */
    public async setMetaData(metaData: Record<string, unknown>): Promise<void> {
        this.checkIfCancelled();

        this.sale.metaData = metaData;
    }

    /**
     * @inheritDoc
     */
    public async preventCancellation(preventCancellation: boolean): Promise<void> {
        this.checkIfCancelled();

        this.sale.isCancellable = !preventCancellation;
    }

    /**
     * @inheritDoc
     */
    public async updateProduct(product: SaleProduct): Promise<void> {
        this.checkIfCancelled();

        const index = this.getIndexOfProduct(product);

        if(product.wasQuantityModified()) {
            const currentPrice = this.products[index].getPrice() || 0;
            const currentRate = this.roundNumber(currentPrice / this.products[index].getQuantity());

            this.products[index]["quantity"] = product.getQuantity();

            const newPrice = this.roundNumber(currentRate * product.getQuantity());

            this.handleSaleProductPriceChange(index, currentPrice, newPrice);
        }

        if(product.wasPriceModified()) {
            const currentPrice = this.products[index].getPrice() || 0;
            const newPrice = product.getPrice() || 0;

            this.handleSaleProductPriceChange(index, currentPrice, newPrice);
        }

        if(product.wasMetaDataModified()) {
            this.products[index]["metaData"] = product.getMetaData();
        }

        product.clearModificationFlags();

        await this.triggerEvent("SALE_UPDATE_PRODUCTS", {
            products: [ this.generateSaleEventProduct(product) ],
        });
    }

    /**
     * Retrieves the index of a product in the sale
     */
    protected getIndexOfProduct(product: SaleProduct): number {
        const index = this.products.findIndex((p) => p.getId() === product.getId());

        if(index === -1) {
            throw new ProductNotExistsError();
        }

        return index;
    }

    /**
     * Retrieves the index of a payment in the sale, or `null` if it can't be matched
     */
    protected getIndexOfPayment(payment: SalePayment): number | null {
        const inSale = this.payments.includes(payment) ? payment : this.addedPayments.get(payment);
        const index = inSale ? this.payments.indexOf(inSale) : -1;

        if(index !== -1) {
            return index;
        }

        const status = payment.getStatus() ?? SalePaymentStatus.APPROVED;
        const matches = this.payments.filter((p) => {
            return p.getId() === payment.getId() &&
                p.getAmount() === payment.getAmount() &&
                (p.getStatus() ?? SalePaymentStatus.APPROVED) === status;
        });

        return matches.length === 1 ? this.payments.indexOf(matches[0]) : null;
    }

    /**
     * Fires the event for a payment that was cancelled or declined
     */
    protected async triggerUnsuccessfulPaymentEvent(payment: SalePayment, reverted = false): Promise<void> {
        await this.triggerEvent(
            payment.getStatus() === SalePaymentStatus.CANCELLED ? "SALE_CANCEL_PAYMENT" : "SALE_DECLINE_PAYMENT",
            { payment: this.generateSaleEventPayment(payment, reverted) }
        );
    }

    /**
     * Clones a sale product so it can be added to the sale
     */
    protected cloneProduct(product: SaleProduct): SaleProduct {
        const clone = new SaleProduct(
            product.getId(),
            product.getQuantity(),
            product.getPrice(),
            product.getIndexAddress()
        );

        clone["note"] = product["note"];
        clone["contains"] = product["contains"];
        clone["edited"] = product["edited"];
        clone["promotions"] = product["promotions"];
        clone["metaData"] = product["metaData"];
        clone["quantityModified"] = product["quantityModified"];
        clone["priceModified"] = product["priceModified"];
        clone["metaDataModified"] = product["metaDataModified"];

        return clone;
    }

    /**
     * Clones a sale payment so it can be added to the sale
     */
    protected clonePayment(payment: SalePayment, reverse = false): SalePayment {
        const updatedAmount = reverse ? payment.getAmount() * -1 : payment.getAmount();

        const clone = new SalePayment(
            payment.getId(),
            updatedAmount,
            payment.getCashout(),
            payment.getStatus(),
            payment.getOptions()
        );

        clone["type"] = payment["type"];
        clone["rounding"] = payment["rounding"];
        clone["metaData"] = payment["metaData"];

        return clone;
    }

    /**
     * Generates a SaleEventProduct from a SaleProduct
     */
    protected generateSaleEventProduct(product: SaleProduct): SaleEventProduct {
        return {
            uuid        : product.getId(),
            type        : product.getType() ?? "Product",
            name        : product.getName() ?? "Unknown Product",
            caseQuantity: product.getCaseQuantity() ?? 1,
            isCase      : (product.getCaseQuantity() ?? 1) / product.getQuantity() === 0,
            quantity    : product.getQuantity(),
            loyalty     : {
                earn  : 0,
                redeem: 0,
            },
            prices: {
                price          : 0,
                unlockedPrice  : 0,
                normal         : 0,
                base           : 0,
                addPrice       : 0,
                removePrice    : 0,
                additionalPrice: 0,
            },
            tax: {
                id    : "tax-rate-id",
                amount: 0,
            },
            surcharge            : null,
            products             : [],
            defaultProducts      : [],
            preventManualDiscount: false,
            special              : false,
            edited               : false,
            promotions           : {},
            rebates              : {},
            giftCard             : null,
            note                 : "",
            userId               : null,
            familyId             : null,
            categoryId           : null,
            tags                 : [],
            canUnlock            : false,
            lockQuantity         : false,
            metaData             : product.getMetaData(),
            lineId               : "",
            priceList            : false,
        };
    }

    /**
     * Generates a SaleEventPayment from a SalePayment
     */
    protected generateSaleEventPayment(payment: SalePayment, reverted = false): SaleEventPayment {
        const status = payment.getStatus() ?? SalePaymentStatus.APPROVED;
        const options = payment.getOptions();

        return {
            method       : payment.getId(),
            type         : payment.getType() ?? "",
            status,
            amount       : payment.getAmount(),
            cashout      : payment.getCashout() ?? 0,
            rounding     : payment.getRounding() ?? 0,
            metadata     : JSON.stringify(payment.getMetaData()),
            registerId   : this.getRegister() ?? "",
            userId       : "",
            reverted,
            uploaded     : false,
            receipt      : options?.receipt,
            subtype      : options?.subtype,
            voucherRefund: options?.voucherRefund,
            cancelledAt  : status === SalePaymentStatus.CANCELLED ? new Date() : null,
        };
    }

    /**
     * Clear the sale data
     */
    public async clearSale(): Promise<void> {
        this.products.length = 0;
        this.products.push(...[]);

        this.payments.length = 0;
        this.payments.push(...[]);

        this.customer = null;
        this.cancelled = false;
        this.sale = {
            internalId: UUID.generate(),
            register  : undefined,
            notes     : {
                sale    : "",
                internal: "",
            },
            totals: {
                sale    : 0,
                paid    : 0,
                savings : 0,
                discount: 0,
            },
            linkedTo      : "",
            orderReference: "",
            refundReason  : "",
            priceSet      : null,
            metaData      : {},
            isCancellable : true,
        };

        await this.triggerEvent("SALE_CLEAR", undefined);
    }
}
