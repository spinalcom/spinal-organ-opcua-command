"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OPCUAFactory = void 0;
const OPCUAService_1 = require("./OPCUAService");
class OPCUAFactory {
    static getOPCUAInstance(url) {
        if (this.services[url])
            return this.services[url];
        const opcuaService = new OPCUAService_1.default(url);
        this.services[url] = opcuaService;
        return opcuaService;
    }
    static prepareOPCUAInstance(url) {
        return __awaiter(this, void 0, void 0, function* () {
            const opcuaService = this.getOPCUAInstance(url);
            console.log(`instance for ${url} preparing...`, opcuaService._id);
            yield opcuaService.checkAndRetablishConnection();
            return opcuaService;
        });
    }
    static resetOPCUAInstance(url) {
        if (this.services[url]) {
            delete this.services[url];
        }
    }
}
exports.OPCUAFactory = OPCUAFactory;
OPCUAFactory.services = {};
exports.default = OPCUAFactory;
//# sourceMappingURL=OPCUAFactory.js.map