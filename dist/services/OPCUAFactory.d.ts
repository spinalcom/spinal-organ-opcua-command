import OPCUAService from "./OPCUAService";
export declare class OPCUAFactory {
    private static services;
    static getOPCUAInstance(url: string): OPCUAService;
    static prepareOPCUAInstance(url: string): Promise<OPCUAService>;
    static resetOPCUAInstance(url: string): void;
}
export default OPCUAFactory;
