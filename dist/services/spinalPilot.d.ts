import OPCUAService from "./OPCUAService";
export declare class SpinalPilot {
    private static _instance;
    private constructor();
    static getInstance(): SpinalPilot;
    sendUpdateRequest(url: string, data: {
        nodeId: string;
        value: any;
        realDataType: string;
    }, opcuaService?: OPCUAService): Promise<{
        statusCode: any;
        dataType: any;
        nodeId: string;
        value: any;
        realDataType: string;
    }>;
}
export default SpinalPilot;
