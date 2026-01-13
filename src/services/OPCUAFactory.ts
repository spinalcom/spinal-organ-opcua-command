import { Model } from "spinal-core-connectorjs";
import OPCUAService from "./OPCUAService";


export class OPCUAFactory {

    private static services: { [key: string]: OPCUAService } = {};

    static getOPCUAInstance(url: string): OPCUAService {
        if (this.services[url]) return this.services[url];

        const opcuaService = new OPCUAService(url);
        this.services[url] = opcuaService;
        return opcuaService;
    }

    static async prepareOPCUAInstance(url: string): Promise<OPCUAService> {
        const opcuaService = this.getOPCUAInstance(url);
        console.log(`instance for ${url} preparing...`, opcuaService._id);

        await opcuaService.checkAndRetablishConnection();
        return opcuaService;
    }

    static resetOPCUAInstance(url: string) {
        if (this.services[url]) {
            delete this.services[url];
        }
    }

}

export default OPCUAFactory;