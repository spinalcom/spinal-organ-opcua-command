"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const spinal_core_connectorjs_type_1 = require("spinal-core-connectorjs_type");
const utils_1 = require("./services/utils");
spinal_core_connectorjs_type_1.FileSystem.onConnectionError = (code) => {
    console.log("redemarrage");
    process.exit(code); // kill le process;
};
(async function () {
    try {
        const spinalUtils = await (0, utils_1.init)();
        const [zoneNodeStartNode, groupDaliStartNode] = await (0, utils_1.getStartNodes)(spinalUtils);
        console.log("getting bmsEndpoints...");
        const { groupDaliNodes, modeFonctionnementNodes } = await (0, utils_1.getBmsEndpointsNodes)(spinalUtils, groupDaliStartNode, zoneNodeStartNode);
        console.log(groupDaliNodes.length, "nodes 'group Dali(s)' found");
        console.log(modeFonctionnementNodes.length, "nodes 'mode fonctionnement(s)' found");
        if (groupDaliNodes.length === 0 && modeFonctionnementNodes.length === 0) {
            throw new Error(`No BMS Endpoint nodes found. Please check your context/category/group names in the config.`);
        }
        console.log("Endpoint initilized");
        console.log("binding endpoints...");
        (0, utils_1.bindEndpoints)(groupDaliNodes, modeFonctionnementNodes);
        console.log("*** Done ***");
    }
    catch (error) {
        console.error(error);
        process.exit(0);
    }
})();
//# sourceMappingURL=index.js.map