import type {
    DirectShopfrontCallbacks,
    DirectShopfrontEventData,
} from "../../ApplicationEvents/DirectShopfront.js";
import { BaseDirectEvent } from "./BaseDirectEvent.js";

export class SaleAddPayment extends BaseDirectEvent<"SALE_ADD_PAYMENT"> {
    constructor(callback: DirectShopfrontCallbacks["SALE_ADD_PAYMENT"]) {
        super(callback);
    }

    /**
     * @inheritDoc
     */
    protected isEventData(event: unknown): event is DirectShopfrontEventData["SALE_ADD_PAYMENT"] {
        if(!event || typeof event !== "object") {
            return false;
        }

        return "payment" in event;
    }

    /**
     * @inheritDoc
     */
    public async emit(event: unknown): Promise<void> {
        if(!this.isEventData(event)) {
            return;
        }

        return this.callback(event);
    }
}
