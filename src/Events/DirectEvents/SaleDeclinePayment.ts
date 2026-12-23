import type {
    DirectShopfrontCallbacks,
    DirectShopfrontEventData,
} from "../../ApplicationEvents/DirectShopfront.js";
import { BaseDirectEvent } from "./BaseDirectEvent.js";

export class SaleDeclinePayment extends BaseDirectEvent<"SALE_DECLINE_PAYMENT"> {
    constructor(callback: DirectShopfrontCallbacks["SALE_DECLINE_PAYMENT"]) {
        super(callback);
    }

    /**
     * @inheritDoc
     */
    protected isEventData(event: unknown): event is DirectShopfrontEventData["SALE_DECLINE_PAYMENT"] {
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
