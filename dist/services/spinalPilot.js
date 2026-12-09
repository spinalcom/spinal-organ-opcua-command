"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpinalPilot = void 0;
const node_opcua_1 = require("node-opcua");
const OPCUAFactory_1 = __importDefault(require("./OPCUAFactory"));
const securityMode = node_opcua_1.MessageSecurityMode["None"];
const securityPolicy = node_opcua_1.SecurityPolicy["None"];
const userIdentity = { type: node_opcua_1.UserTokenType.Anonymous };
class SpinalPilot {
    constructor() { }
    static getInstance() {
        if (!this._instance)
            this._instance = new SpinalPilot();
        return this._instance;
    }
    async sendUpdateRequest(url, data, opcuaService) {
        let err, dataType, statusCode;
        try {
            if (!opcuaService)
                opcuaService = OPCUAFactory_1.default.getOPCUAInstance(url);
            const res = await opcuaService.writeNode(data.nodeId, data.value, data.realDataType);
            statusCode = res.statusCode;
            dataType = res.dataType;
        }
        catch (error) {
            err = error;
        }
        // Disconnect after operation
        // await opcuaService.disconnect();
        if (err)
            throw err;
        return { ...data, statusCode, dataType };
    }
}
exports.SpinalPilot = SpinalPilot;
exports.default = SpinalPilot;
//# sourceMappingURL=spinalPilot.js.map