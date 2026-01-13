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
exports.OPCUAService = void 0;
const node_opcua_1 = require("node-opcua");
const events_1 = require("events");
const make_certificate_1 = require("./make_certificate");
const utils_1 = require("./utils");
const crypto_1 = require("crypto");
const securityMode = node_opcua_1.MessageSecurityMode["None"];
const securityPolicy = node_opcua_1.SecurityPolicy["None"];
const userIdentity = { type: node_opcua_1.UserTokenType.Anonymous };
class OPCUAService extends events_1.EventEmitter {
    constructor(url) {
        super();
        this.userIdentity = { type: node_opcua_1.UserTokenType.Anonymous };
        this.verbose = false;
        this.endpointUrl = "";
        this.isReconnecting = false;
        this._id = "";
        this.endpointUrl = url;
        this._id = (0, crypto_1.randomUUID)();
    }
    checkAndRetablishConnection() {
        return __awaiter(this, void 0, void 0, function* () {
            if (this.client && this.session)
                return;
            yield this.createClient();
            yield this.connect(userIdentity);
        });
    }
    createClient() {
        return __awaiter(this, void 0, void 0, function* () {
            if (!this.client) {
                const { certificateFile, clientCertificateManager, applicationUri, applicationName } = yield make_certificate_1.default;
                this.client = node_opcua_1.OPCUAClient.create({
                    securityMode: node_opcua_1.MessageSecurityMode.None,
                    securityPolicy: node_opcua_1.SecurityPolicy.None,
                    endpointMustExist: false,
                    defaultSecureTokenLifetime: 30 * 1000,
                    requestedSessionTimeout: 50 * 1000,
                    keepSessionAlive: true,
                    transportTimeout: 5 * 60 * 1000,
                    // connectionStrategy: {
                    //     maxRetry: 3,
                    //     initialDelay: 1000,
                    //     // maxDelay: 10 * 1000,
                    // },
                });
                this._listenClientEvents();
            }
            return this.client;
        });
    }
    ////////////////////////////////////////////////////////////
    //					OPCUA Client			 			  //
    ////////////////////////////////////////////////////////////
    _createSession(client) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const session = yield (client || this.client).createSession(this.userIdentity);
                if (!client) { // if no client is provided, set the session to the instance variable
                    this.session = session;
                    this._listenSessionEvent();
                }
                return session;
            }
            catch (err) {
                console.log(" Cannot create session ", err.toString());
            }
        });
    }
    _listenClientEvents() {
        this.client.on("backoff", (number, delay) => {
            console.log(`retring to connect to ${this.endpointUrl}`);
        });
        // this.client.on("start_reconnection", () => console.log("Starting reconnection to" + this.endpointUrl));
        this.client.on("after_reconnection", () => {
            console.log(`Auto reconnection to ${this.endpointUrl} successed`);
        });
        this.client.on("connection_lost", () => {
            console.log(` Connection lost to ${this.endpointUrl}`);
            this.reconnect();
        });
    }
    _listenSessionEvent() {
        this.session.on("session_closed", () => {
            // console.log(" Warning => Session closed");
            this.reconnect();
        });
        // this.session.on("keepalive", () => {
        // 	// console.log("session keepalive");
        // })
        this.session.on("keepalive_failure", () => {
            this.reconnect();
        });
    }
    reconnect() {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                if (this.isReconnecting)
                    return;
                this.isReconnecting = true;
                yield this.client.disconnect();
                yield this.connect();
                this.isReconnecting = false;
                console.log(`Manual reconnection to ${this.endpointUrl} successed`);
            }
            catch (error) {
                console.log(`Reconnection failed to ${this.endpointUrl}`, error);
                this.isReconnecting = false;
                // OPCUAFactory.resetOPCUAInstance(this.endpointUrl); // reset the instance in the factory
            }
        });
    }
    createSubscription() {
        return __awaiter(this, void 0, void 0, function* () {
            if (!this.session) {
                yield this._createSession();
            }
            try {
                const parameters = {
                    requestedPublishingInterval: 500,
                    requestedLifetimeCount: 10,
                    requestedMaxKeepAliveCount: 5,
                    maxNotificationsPerPublish: 10,
                    publishingEnabled: true,
                    priority: 1
                };
                this.subscription = yield this.session.createSubscription2(parameters);
            }
            catch (error) {
                console.log("cannot create subscription !");
            }
        });
    }
    connect(userIdentity) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                this.userIdentity = userIdentity || { type: node_opcua_1.UserTokenType.Anonymous };
                yield this.client.connect(this.endpointUrl);
                yield this._createSession();
                yield this.createSubscription();
            }
            catch (error) {
                throw error;
            }
        });
    }
    disconnect() {
        return __awaiter(this, void 0, void 0, function* () {
            if (this.session) {
                const session = this.session;
                this.session = undefined;
                yield session.close();
            }
            yield this.client.disconnect();
        });
    }
    writeNode(nodeId, value, realDataType) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!this.session) {
                yield this._createSession();
            }
            // const { dataType, arrayDimension, valueRank } = await this._getNodesDetails(node);
            let PossibleDataType = yield this._getDataType(value);
            try {
                const realDataTypeIsValid = realDataType && !["null", "undefined"].includes(realDataType.toLowerCase());
                if (realDataTypeIsValid)
                    PossibleDataType.unshift(node_opcua_1.DataType[realDataType]); // add the real data type at first position if provided and valid
                let statusCode;
                let isGood = false; // check we found a data type
                let dataTypeAccepted = null;
                while (!isGood && PossibleDataType.length) {
                    const dataType = PossibleDataType.shift();
                    if (!dataType)
                        throw new Error("No data type found for value: " + value);
                    let tempValue = value;
                    if (dataType == node_opcua_1.DataType.Boolean)
                        tempValue = value == 0 ? false : true; // convert 1 and 0 to boolean
                    statusCode = yield this.session.writeSingleNode(nodeId.toString(), { dataType, value: tempValue });
                    if (statusCode.isGoodish()) {
                        isGood = true;
                        dataTypeAccepted = dataType;
                    }
                }
                console.log("statusCode ==>", statusCode);
                if (!isGood)
                    throw new Error("Invalid value or data type for node");
                return { statusCode, dataType: dataTypeAccepted };
                // const _value = this._parseValue(valueRank, arrayDimension, dataType, value);
                // console.log("Value in writeNode() => ", _value);
                // const writeValue = new WriteValue({
                // 	nodeId: node.nodeId,
                // 	attributeId: AttributeIds.Value,
                // 	value: { value: _value },
                // });
                // let statusCode = await this.session.write(writeValue);
                // return statusCode;
            }
            catch (error) {
                console.log("error writing value", error);
                // return StatusCodes.BadInternalError;
                throw error;
            }
        });
    }
    _getDataType(value) {
        // try {
        // 	const dataTypeId = resolveNodeId(nodeId);
        // 	const dataType = await findBasicDataType(this.session, dataTypeId);
        // 	return dataType;
        // } catch (error) {
        // 	return this.detectOPCUAValueType(nodeId);
        // }
        if (!isNaN(value)) {
            const numerics = [node_opcua_1.DataType.Float, node_opcua_1.DataType.Double, node_opcua_1.DataType.Int16, node_opcua_1.DataType.Int32, node_opcua_1.DataType.Int64, node_opcua_1.DataType.UInt16, node_opcua_1.DataType.UInt32, node_opcua_1.DataType.UInt64];
            if (value == 0 || value == 1)
                return [...numerics, node_opcua_1.DataType.Boolean]; // if the value is 0 or 1, it can be a boolean or a numeric type
            return numerics; // if the value is a number, it can be a numeric type
        }
        if (typeof value == "string") {
            return [node_opcua_1.DataType.String, node_opcua_1.DataType.LocalizedText, node_opcua_1.DataType.XmlElement]; // if the value is a string, it can be a string or a localized text
        }
        if (typeof value == "boolean") {
            return [node_opcua_1.DataType.Boolean];
        }
        if (value instanceof Date) {
            return [node_opcua_1.DataType.DateTime];
        }
        return [node_opcua_1.DataType.Null]; // if the value is not recognized, return null
    }
    _getNodesDetails(nodeId) {
        return __awaiter(this, void 0, void 0, function* () {
            const arrayDimensionDataValue = yield this.session.read({ nodeId: nodeId, attributeId: node_opcua_1.AttributeIds.ArrayDimensions });
            const valueRankDataValue = yield this.session.read({ nodeId: nodeId, attributeId: node_opcua_1.AttributeIds.ValueRank });
            const arrayDimension = arrayDimensionDataValue.value.value;
            const valueRank = valueRankDataValue.value.value;
            const dataType = yield this._getDataType(nodeId.toString());
            return { dataType, arrayDimension, valueRank };
        });
    }
    detectOPCUAValueType(nodeId) {
        return __awaiter(this, void 0, void 0, function* () {
            const resValue = yield this.readNode({ nodeId: (0, node_opcua_1.coerceNodeId)(nodeId) });
            if (!resValue && !resValue[0]) {
                const valuesFormatted = this._formatDataValue(resValue[0]);
                if (valuesFormatted && valuesFormatted.dataType)
                    return node_opcua_1.DataType[valuesFormatted.dataType];
                return node_opcua_1.DataType[typeof valuesFormatted.value];
            }
        });
    }
    readNode(node) {
        return __awaiter(this, void 0, void 0, function* () {
            if (!Array.isArray(node))
                node = [node];
            return this.session.read(node);
        });
    }
    ///////////////////////////////////////////////////////
    //					Utils							 //
    ///////////////////////////////////////////////////////
    _parseValue(valueRank, arrayDimension, dataType, value) {
        const arrayType = valueRank === -1 ? node_opcua_1.VariantArrayType.Scalar : valueRank === 1 ? node_opcua_1.VariantArrayType.Array : node_opcua_1.VariantArrayType.Matrix;
        const dimensions = arrayType === node_opcua_1.VariantArrayType.Matrix ? arrayDimension : undefined;
        const _value = new node_opcua_1.Variant({
            dataType,
            arrayType,
            dimensions,
            value: this.coerceStringToDataType(dataType, arrayType, node_opcua_1.VariantArrayType, value),
        });
        return _value;
    }
    coerceStringToDataType(dataType, arrayType, VariantArrayType, data) {
        const c = (0, utils_1.coerceFunc)(dataType);
        if (arrayType === VariantArrayType.Scalar) {
            return c(data);
        }
        else {
            return data.map((d) => c(d));
        }
    }
    _formatDataValue(dataValue) {
        var _a, _b, _c, _d, _e;
        // if dataValue.value is a Variant return the value of the Variant
        if (typeof ((_a = dataValue === null || dataValue === void 0 ? void 0 : dataValue.value) === null || _a === void 0 ? void 0 : _a.value) !== "undefined") {
            const obj = { dataType: node_opcua_1.DataType[(_b = dataValue === null || dataValue === void 0 ? void 0 : dataValue.value) === null || _b === void 0 ? void 0 : _b.dataType], value: undefined };
            switch ((_c = dataValue === null || dataValue === void 0 ? void 0 : dataValue.value) === null || _c === void 0 ? void 0 : _c.arrayType) {
                /*case VariantArrayType.Scalar:
                    obj.value = dataValue?.value?.value;
                    break;
                    */
                case node_opcua_1.VariantArrayType.Array:
                    obj.value = (_d = dataValue === null || dataValue === void 0 ? void 0 : dataValue.value) === null || _d === void 0 ? void 0 : _d.value.join(",");
                    break;
                default:
                    let value = (_e = dataValue === null || dataValue === void 0 ? void 0 : dataValue.value) === null || _e === void 0 ? void 0 : _e.value;
                    if (value == null)
                        value = "null";
                    obj.value = value;
                    break;
            }
            return obj;
        }
        // if dataValue.value is not a Variant, return the value and dataType
        if (typeof dataValue.value !== "object") {
            if (dataValue.value == null)
                dataValue.value = "null";
            return dataValue;
        }
        return null;
    }
    getNodeIdByPath(path) {
        return __awaiter(this, void 0, void 0, function* () {
            var _a;
            try {
                if (!path.startsWith("/Objects"))
                    path = "/Objects" + path;
                if (path.endsWith("/"))
                    path = path.slice(0, -1); // remove trailing slash
                const browsePaths = (0, node_opcua_1.makeBrowsePath)("RootFolder", path);
                const nodesFound = yield this.session.translateBrowsePath(browsePaths);
                if (!nodesFound.targets || nodesFound.targets.length === 0)
                    return;
                return (_a = nodesFound.targets[0].targetId) === null || _a === void 0 ? void 0 : _a.toString();
            }
            catch (error) {
                return;
            }
        });
    }
}
exports.OPCUAService = OPCUAService;
exports.default = OPCUAService;
//# sourceMappingURL=OPCUAService.js.map