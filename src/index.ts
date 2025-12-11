import { FileSystem } from "spinal-core-connectorjs_type"
import { bindEndpoints, getBmsEndpointsNodes, getStartNodes, init } from "./services/utils";


FileSystem.onConnectionError = (code: number) => {
    console.log("redemarrage");
    process.exit(code); // kill le process;
}


(async function () {
    try {

        const spinalUtils = await init();
        const [zoneNodeStartNode, groupDaliStartNode] = await getStartNodes(spinalUtils);

        console.log("getting bmsEndpoints...")
        const { groupDaliNodes, modeFonctionnementNodes } = await getBmsEndpointsNodes(spinalUtils, groupDaliStartNode, zoneNodeStartNode);

        console.log(groupDaliNodes.length, "nodes 'group Dali(s)' found");
        console.log(modeFonctionnementNodes.length, "nodes 'mode fonctionnement(s)' found");

        if (groupDaliNodes.length === 0 && modeFonctionnementNodes.length === 0) {
            throw new Error(`No BMS Endpoint nodes found. Please check your context/category/group names in the config.`);
        }

        console.log("Endpoint initilized");

        console.log("binding endpoints...")
        bindEndpoints(groupDaliNodes, modeFonctionnementNodes);
        console.log("*** Done ***")

    } catch (error) {
        console.error(error);
        process.exit(0);
    }
})();




