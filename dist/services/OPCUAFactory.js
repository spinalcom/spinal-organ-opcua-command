"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.OPCUAFactory = void 0;
const OPCUAService_1 = __importDefault(require("./OPCUAService"));
class OPCUAFactory {
    static { this.services = {}; }
    static getOPCUAInstance(url) {
        if (this.services[url])
            return this.services[url];
        const opcuaService = new OPCUAService_1.default(url);
        this.services[url] = opcuaService;
        return opcuaService;
    }
    static async prepareOPCUAInstance(url) {
        const opcuaService = this.getOPCUAInstance(url);
        console.log(`instance for ${url} preparing...`, opcuaService._id);
        await opcuaService.checkAndRetablishConnection();
        return opcuaService;
    }
    static resetOPCUAInstance(url) {
        if (this.services[url]) {
            delete this.services[url];
        }
    }
}
exports.OPCUAFactory = OPCUAFactory;
exports.default = OPCUAFactory;
//# sourceMappingURL=OPCUAFactory.js.map