import { SagaContext } from "./saga-context.js";

export interface SagaStep {
    exceute(context : SagaStep) : Promise<SagaStep>;
    compensate(context : SagaContext) : Promise<void>;
    getName() : string
}