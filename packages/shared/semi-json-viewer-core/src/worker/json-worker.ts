import type { FormattingOptions } from 'jsonc-parser';
import type { IModelContentChangeEvent } from '../common/emitter-events';
import { createModel } from '../model';
import type { JSONModel } from '../model/json-model';
import { formatJson, getFoldingRanges, doValidate, parseJsonAst } from '../service/json-service';

export class JsonWorker {
    #model: JSONModel;

    constructor(value: string) {
        this.#model = createModel(value);
    }

    getModel() {
        return this.#model;
    }

    format(options: FormattingOptions) {
        return formatJson(this.#model, options);
    }

    foldRange() {
        return getFoldingRanges(this.#model);
    }

    validate() {
        return doValidate(this.#model);
    }

    updateModel(op: IModelContentChangeEvent | IModelContentChangeEvent[]) {
        this.#model.applyOperation(op);
        return op;
    }

    undo() {
        this.#model.undo();
    }

    redo() {
        this.#model.redo();
    }

    parse() {
        return parseJsonAst(this.#model);
    }
}
