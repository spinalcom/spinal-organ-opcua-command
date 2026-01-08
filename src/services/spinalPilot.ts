import { SpinalOPCUAPilot, IRequest } from "spinal-model-opcua";
import { IEndpointData } from "./SpinalGraphUtils";
import { MessageSecurityMode, OPCUAClient, SecurityPolicy, UserIdentityInfo, UserTokenType } from "node-opcua";
import OPCUAService from "./OPCUAService";
import OPCUAFactory from "./OPCUAFactory";



const securityMode: MessageSecurityMode = MessageSecurityMode["None"] as any as MessageSecurityMode;
const securityPolicy = (SecurityPolicy as any)["None"];
const userIdentity: UserIdentityInfo = { type: UserTokenType.Anonymous };


export class SpinalPilot {
    private static _instance: SpinalPilot;
    private constructor() { }

    public static getInstance() {
        if (!this._instance) this._instance = new SpinalPilot();
        return this._instance;
    }


    public async sendUpdateRequest(url: string, data: { nodeId: string, value: any }, opcuaService?: OPCUAService) {
        let err;
        try {
            if (!opcuaService) opcuaService = OPCUAFactory.getOPCUAInstance(url);

            await opcuaService.writeNode(data.nodeId, data.value);
        } catch (error) {
            err = error;
        }

        // Disconnect after operation
        // await opcuaService.disconnect();
        if (err) throw err;

        return data;
    }

}

export default SpinalPilot;