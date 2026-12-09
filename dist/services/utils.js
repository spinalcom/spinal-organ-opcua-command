"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.coerceFunc = exports.coerceNoop = exports.coerceNumberR = exports.coerceNumber = exports.coerceBoolean = void 0;
exports.init = init;
exports.getStartNodes = getStartNodes;
exports.getBmsEndpointsNodes = getBmsEndpointsNodes;
exports.bindEndpoints = bindEndpoints;
exports._bindEndpointcallback = _bindEndpointcallback;
exports.getInitZoneAttribute = getInitZoneAttribute;
exports.getOrCreateAttribute = getOrCreateAttribute;
exports.addAEndpointsToMap = addAEndpointsToMap;
exports._sendUpdateRequest = _sendUpdateRequest;
exports._consumeBatch = _consumeBatch;
exports.getServerUrl = getServerUrl;
exports.coerceStringToDataType = coerceStringToDataType;
const SpinalGraphUtils_1 = __importDefault(require("./SpinalGraphUtils"));
const spinal_env_viewer_plugin_documentation_service_1 = require("spinal-env-viewer-plugin-documentation-service");
const spinalPilot_1 = __importDefault(require("./spinalPilot"));
const node_opcua_1 = require("node-opcua");
const env_1 = __importDefault(require("./env"));
const spinal_core_connectorjs_type_1 = require("spinal-core-connectorjs_type");
const spinal_lib_organ_monitoring_1 = __importDefault(require("spinal-lib-organ-monitoring"));
const EndpointProcess_1 = __importDefault(require("./EndpointProcess"));
const OPCUAFactory_1 = __importDefault(require("./OPCUAFactory"));
const nodeBindedForTheFirstTime = {};
/////////////////////////////////////////////////////////////////////////
//                             Nodes                                   //
/////////////////////////////////////////////////////////////////////////
async function init() {
    const url = `${env_1.default.protocol}://${env_1.default.userId}:${env_1.default.password}@${env_1.default.host}:${env_1.default.port}/`;
    const connect = spinal_core_connectorjs_type_1.spinalCore.connect(url);
    await spinal_lib_organ_monitoring_1.default.init(connect, env_1.default.organ_name, env_1.default.host, env_1.default.protocol, parseInt(env_1.default.port));
    const spinalUtils = SpinalGraphUtils_1.default.getInstance();
    await spinalUtils.init(connect, env_1.default.digitaltwin_path);
    return spinalUtils;
}
async function getStartNodes(spinalUtils) {
    const endpointStartNodeProm = spinalUtils.getStartNode(env_1.default.command_context_name, env_1.default.command_category_name, env_1.default.command_group_name);
    const zoneStartNodeProm = spinalUtils.getStartNode(env_1.default.zone_context_name, env_1.default.zone_category_name, env_1.default.zone_group_name);
    return Promise.all([zoneStartNodeProm, endpointStartNodeProm]);
}
async function getBmsEndpointsNodes(spinalUtils, groupDaliNodes, modeFonctionnement) {
    const groupDaliProm = spinalUtils.getBmsEndpointNode(groupDaliNodes.startNode, groupDaliNodes.context);
    const modeFonctionnementProm = spinalUtils.getZoneModeFonctionnement(modeFonctionnement.startNode, modeFonctionnement.context);
    return Promise.all([groupDaliProm, modeFonctionnementProm]).then(([groupDaliNodes, modeFonctionnementNodes]) => {
        return { groupDaliNodes, modeFonctionnementNodes };
    });
}
/////////////////////////////////////////////////////////////////////////
//                             Bind Endpoints                          //
/////////////////////////////////////////////////////////////////////////
function bindEndpoints(groupDaliEndpoints, modeFonctionnementEndpoints) {
    getEndpointsGatewayAndConnect([...groupDaliEndpoints, ...modeFonctionnementEndpoints]);
    const executeCallbackOnConstruct = true; // false does not work, it's why it's true
    new EndpointProcess_1.default(groupDaliEndpoints, (node) => _bindEndpointcallback(node, false), executeCallbackOnConstruct);
    new EndpointProcess_1.default(modeFonctionnementEndpoints, (node) => _bindEndpointcallback(node, true), executeCallbackOnConstruct);
}
function getEndpointsGatewayAndConnect(endpoints) {
    const urls = new Set();
    const promises = endpoints.map(model => SpinalGraphUtils_1.default.getInstance().getEndpointDataInMap(model.node));
    return Promise.all(promises).then((endpointsData) => {
        for (const data of endpointsData) {
            const url = getServerUrl(data.serverInfo);
            if (!urls.has(url)) {
                urls.add(url);
                OPCUAFactory_1.default.prepareOPCUAInstance(url);
            }
        }
    });
}
async function _bindEndpointcallback(node, isModeFonctionnement = false) {
    const path = node.info?.path?.get().replace("/Objects", "");
    let initZoneAttribute = await getInitZoneAttribute(node, isModeFonctionnement); // call to create the attribute if not exist
    try {
        const itsFirstTime = !nodeBindedForTheFirstTime[node.getId().get()];
        // on first time, just set the flag to true and return
        // because the bind is executed on the initialization of the EndpointProcess
        if (itsFirstTime) {
            console.log(`[${path}] - binded`);
            nodeBindedForTheFirstTime[node.getId().get()] = true;
            return; // avoid multiple call on the same node}
        }
        await _sendUpdateRequest(node);
        if (initZoneAttribute)
            initZoneAttribute.value.set("1");
        console.log(`[${path}] - updated successfully`);
    }
    catch (error) {
        if (initZoneAttribute)
            initZoneAttribute.value.set("-1");
        console.log(`[${path}] updating failed, due to "${error.message}"`);
    }
}
async function getInitZoneAttribute(node, isModeFonctionnement) {
    if (!isModeFonctionnement)
        return;
    const { attribute_category, init_zone_attribute_name, attribute_default_value } = env_1.default;
    return getOrCreateAttribute(node, attribute_category, init_zone_attribute_name, attribute_default_value);
}
async function getOrCreateAttribute(node, attributeCategory, attributeName, attributeValue = "null") {
    const [attribute] = await spinal_env_viewer_plugin_documentation_service_1.attributeService.getAttributesByCategory(node, attributeCategory, attributeName);
    if (attribute)
        return attribute;
    const category = await spinal_env_viewer_plugin_documentation_service_1.attributeService.addCategoryAttribute(node, attributeCategory);
    return spinal_env_viewer_plugin_documentation_service_1.attributeService.addAttributeByCategory(node, category, attributeName, attributeValue);
}
async function addAEndpointsToMap(nodes) {
    if (!Array.isArray(nodes))
        nodes = [nodes];
    const spinalUtils = SpinalGraphUtils_1.default.getInstance();
    const result = await _consumeBatch(nodes.map((node) => () => spinalUtils.addEndpointsToMap(node)), 50);
    return result;
    // const promises = nodes.map((node: SpinalNode) => spinalUtils.addEndpointsToMap(node));
    // const result = await Promise.allSettled(promises);
    // return result
    // .filter((res) => res.status === "fulfilled")
    // .map((res) => (res as PromiseFulfilledResult<IEndpointData>).value);
}
// export async function _sendUpdateRequest(node: SpinalNode): Promise<{ first: boolean, data: IEndpointData }> {
async function _sendUpdateRequest(node) {
    const graphUtils = SpinalGraphUtils_1.default.getInstance();
    const id = node.getId().get();
    let data = await graphUtils.getEndpointDataInMap(node);
    // this condition is only true on initialization
    // if (!data) return { first: true, data: await graphUtils.addEndpointsToMap(node) };
    if (!data)
        throw `node ${id} is not found in the map`;
    if (!data.serverInfo)
        throw `this node is not link to an opcua network context`;
    const value = data.attribute.value.get();
    console.log(`[${node.info.path.get().replace("/Objects", "")}] will change value to ${value}`);
    const url = getServerUrl(data.serverInfo);
    const opcuaService = OPCUAFactory_1.default.getOPCUAInstance(url);
    await opcuaService.checkAndRetablishConnection();
    let nodeId = await opcuaService.getNodeIdByPath(data.node.info?.path?.get());
    if (!nodeId) {
        console.warn(`can't find nodeId for node ${data.node.getName().get()} with path ! it will try with old idNetwork`);
        nodeId = data.node.info?.idNetwork?.get();
    }
    node.info?.idNetwork?.set(nodeId); // update idNetwork with the correct nodeId;
    const res = await spinalPilot_1.default.getInstance().sendUpdateRequest(url, { nodeId, value, realDataType: data.element?.dataType?.get() }, opcuaService); // send request to OPCUA Server
    data.element.currentValue.set(value); // change element value in graph
    const { statusCode, dataType } = res;
    const realDataType = node_opcua_1.DataType[dataType];
    if (data.element.dataType)
        data.element.dataType.set(realDataType);
    else
        data.element.add_attr({ dataType: realDataType });
    return data;
    // return { first: false, data };
}
async function _consumeBatch(promises, batchSize = 10) {
    let index = 0;
    const result = [];
    while (index < promises.length) {
        let endIndex = index + batchSize;
        if (promises.length <= endIndex)
            endIndex = promises.length;
        const slice = promises.slice(index, endIndex);
        const resProm = await Promise.all(slice.map((e) => e()));
        result.push(...resProm);
        index = endIndex;
    }
    return result;
}
/////////////////////////////////////////////////////////////////////////
//                             OPCUA Utils                             //   
/////////////////////////////////////////////////////////////////////////
function getServerUrl(serverInfo) {
    let endpoint = serverInfo?.endpoint || "";
    if (!endpoint.startsWith("/"))
        endpoint = `/${endpoint}`;
    if (!endpoint.endsWith("/"))
        endpoint = endpoint.substring(0, endpoint.length - 1);
    const ip = serverInfo.address || serverInfo.ip;
    return `opc.tcp://${ip}:${serverInfo.port}${endpoint}`;
}
const coerceBoolean = (data) => {
    return data === "true" || data === "1" || data === true;
};
exports.coerceBoolean = coerceBoolean;
const coerceNumber = (data) => {
    return parseInt(data, 10);
};
exports.coerceNumber = coerceNumber;
const coerceNumberR = (data) => {
    return parseFloat(data);
};
exports.coerceNumberR = coerceNumberR;
const coerceNoop = (data) => data;
exports.coerceNoop = coerceNoop;
const coerceFunc = (dataType) => {
    switch (dataType) {
        case node_opcua_1.DataType.Boolean:
            return exports.coerceBoolean;
        case node_opcua_1.DataType.Int16:
        case node_opcua_1.DataType.Int32:
        case node_opcua_1.DataType.Int64:
        case node_opcua_1.DataType.UInt16:
        case node_opcua_1.DataType.UInt32:
        case node_opcua_1.DataType.UInt64:
            return exports.coerceNumber;
        case node_opcua_1.DataType.Double:
        case node_opcua_1.DataType.Float:
            return exports.coerceNumberR;
        default:
            return exports.coerceNoop;
    }
};
exports.coerceFunc = coerceFunc;
function coerceStringToDataType(dataType, arrayType, VariantArrayType, data) {
    const c = (0, exports.coerceFunc)(dataType);
    if (arrayType === VariantArrayType.Scalar) {
        return c(data);
    }
    else {
        return data.map((d) => c(d));
    }
}
//# sourceMappingURL=utils.js.map