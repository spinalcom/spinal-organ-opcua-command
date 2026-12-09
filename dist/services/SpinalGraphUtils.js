"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.SpinalGraphUtils = void 0;
const spinal_core_connectorjs_type_1 = require("spinal-core-connectorjs_type");
const spinal_model_bmsnetwork_1 = require("spinal-model-bmsnetwork");
const env_1 = __importDefault(require("./env"));
const utils_1 = require("./utils");
class SpinalGraphUtils {
    // public context: SpinalContext;
    constructor() {
        this._isInitialized = new Map();
    }
    static getInstance() {
        if (!this._instance)
            this._instance = new SpinalGraphUtils();
        return this._instance;
    }
    get graph() {
        return this._graph;
    }
    init(connect, digitaltwinPath) {
        return new Promise((resolve, reject) => {
            spinal_core_connectorjs_type_1.spinalCore.load(connect, digitaltwinPath, (graph) => {
                this._graph = graph;
                resolve(graph);
            }, () => reject(new Error(`No digitaltwin found at ${digitaltwinPath}`)));
        });
    }
    async getStartNode(contextName, categoryName, groupName) {
        try {
            const context = await this.graph.getContext(contextName);
            if (!context)
                throw new Error(`No context found for "${contextName}"`);
            let group = null;
            let category = null;
            if (groupName && !categoryName)
                throw new Error(`"COMMAND_CATEGORY_NAME" is mandatory, when "COMMAND_GROUP_NAME" is specified`);
            if (categoryName) {
                category = await this._getCategoryByName(context, categoryName);
                if (!category)
                    throw new Error(`no category found for "${categoryName}"`);
            }
            if (groupName && category) {
                group = await this._getGroupByName(context, category, groupName);
                if (!group)
                    throw new Error(`no group found for "${groupName}"`);
            }
            return { context, startNode: group || category || context };
        }
        catch (error) {
            return { context: null, startNode: null };
        }
    }
    async getBmsEndpointNode(startNode, context) {
        if (!context || !startNode)
            return [];
        const nodes = await this.findInContextAnCreateAttribute(context, startNode, (node) => node.getType().get() === spinal_model_bmsnetwork_1.SpinalBmsEndpoint.nodeTypeName, true);
        return nodes.map(el => ({ directModificationDate: el.info.directModificationDate, node: el }));
    }
    // public async getZoneModeFonctionnement(startNode: SpinalNode, context: SpinalContext): Promise<(TModels & { zone: SpinalNode })[]> {
    async getZoneModeFonctionnement(startNode, context) {
        if (!context || !startNode)
            return [];
        const modeF = await this.findInContextAnCreateAttribute(context, startNode, (node) => node.getType().get() === spinal_model_bmsnetwork_1.SpinalBmsEndpoint.nodeTypeName, true);
        return modeF.map(el => ({ directModificationDate: el.info.directModificationDate, node: el }));
    }
    findInContextAnCreateAttribute(context, startNode, condition, createControlValueAttibut = false) {
        return startNode.findInContextAsyncPredicate(context, async (node) => {
            if (condition(node)) {
                if (createControlValueAttibut)
                    await this._getEndpointControlValue(node);
                return true;
            }
        });
    }
    async getEndpointDataInMap(node) {
        const id = node.getId().get();
        const data = this._isInitialized[id];
        if (data)
            return data;
        return this.addEndpointsToMap(node);
    }
    async addEndpointsToMap(node) {
        const id = node.getId().get();
        const { attribute, element, serverInfo } = await this.getEndpointData(node);
        // const url = getServerUrl(serverInfo);
        // await OPCUAFactory.prepareOPCUAInstance(url);
        this._isInitialized[id] = { node, attribute, element, serverInfo };
        return this._isInitialized[id];
        // _self._isInitialized[id] = data;
    }
    async getEndpointData(endpointNode) {
        const [element, attribute, serverInfo] = await Promise.all([
            endpointNode.getElement(),
            this._getEndpointControlValue(endpointNode),
            this._getEndpointServer(endpointNode)
        ]);
        return { element, attribute, serverInfo };
    }
    ////////////////////////////////////////////// PRIVATES METHODS
    async _getCategoryByName(context, categoryName) {
        const categories = await context.getChildrenInContext(context);
        return categories.find(el => el.getName().get() === categoryName);
    }
    async _getGroupByName(context, category, groupName) {
        const groups = await category.getChildrenInContext(context);
        return groups.find(el => el.getName().get() === groupName);
    }
    async _getEndpointControlValue(endpointNode) {
        const { attribute_category, endpoint_control_value_name, attribute_default_value } = env_1.default;
        return (0, utils_1.getOrCreateAttribute)(endpointNode, attribute_category, endpoint_control_value_name, attribute_default_value);
    }
    async _getEndpointServer(endpointNode) {
        const found = await endpointNode.findOneParent([spinal_model_bmsnetwork_1.SpinalBmsNetwork.relationName, spinal_model_bmsnetwork_1.SpinalBmsDevice.relationName, spinal_model_bmsnetwork_1.SpinalBmsEndpointGroup.relationName, spinal_model_bmsnetwork_1.SpinalBmsEndpoint.relationName], (node) => {
            // return node.getType().get() === SpinalBmsNetwork.nodeTypeName;
            return node.getType().get() === spinal_model_bmsnetwork_1.SpinalBmsDevice.nodeTypeName;
        });
        // if (found) return found.info?.serverInfo?.get();
        if (found)
            return found.info?.server?.get();
    }
}
exports.SpinalGraphUtils = SpinalGraphUtils;
exports.default = SpinalGraphUtils;
//# sourceMappingURL=SpinalGraphUtils.js.map