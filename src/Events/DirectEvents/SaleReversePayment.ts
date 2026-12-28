import type {
    DirectShopfrontCallbacks,
    DirectShopfrontEventData,
} from "../../ApplicationEvents/DirectShopfront.js";
import { BaseDirectEvent } from "./BaseDirectEvent.js";

export class SaleReversePayment extends BaseDirectEvent<"SALE_REVERSE_PAYMENT"> {
    constructor(callback: DirectShopfrontCallbacks["SALE_REVERSE_PAYMENT"]) {
        super(callback);
    }

    /**
     * @inheritDoc
     */
    protected isEventData(event: unknown): event is DirectShopfrontEventData["SALE_REVERSE_PAYMENT"] {
        if(!event || typeof event !== "object") {
            return false;
        }

        return "payment" in event && "index" in event;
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
