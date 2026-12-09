import { OPCUAClient, UserIdentityInfo, NodeId, DataValue } from "node-opcua";
import { EventEmitter } from "events";
export declare class OPCUAService extends EventEmitter {
    private client?;
    private session?;
    private subscription?;
    private userIdentity;
    verbose: boolean;
    private endpointUrl;
    private isReconnecting;
    _id: string;
    constructor(url: string);
    checkAndRetablishConnection(): Promise<void>;
    createClient(): Promise<OPCUAClient<import("node-opcua", { with: { "resolution-mode": "import" } }).OPCUAClientBaseEvents>>;
    private _createSession;
    private _listenClientEvents;
    private _listenSessionEvent;
    private reconnect;
    createSubscription(): Promise<void>;
    connect(userIdentity?: UserIdentityInfo): Promise<void>;
    disconnect(): Promise<void>;
    writeNode(nodeId: string, value: any, realDataType?: string): Promise<any>;
    private _getDataType;
    private _getNodesDetails;
    private detectOPCUAValueType;
    readNode(node: {
        nodeId: NodeId;
    } | {
        nodeId: NodeId;
    }[]): Promise<DataValue[]>;
    private _parseValue;
    private coerceStringToDataType;
    private _formatDataValue;
    getNodeIdByPath(path?: string): Promise<string>;
}
export default OPCUAService;
