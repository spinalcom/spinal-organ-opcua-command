"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const path = __importStar(require("path"));
const dotenv = __importStar(require("dotenv"));
dotenv.config({ path: path.resolve(__dirname, "../../.env"), debug: true });
const env_data = {
    // hub
    userId: process.env.USER_ID,
    password: process.env.PASSWORD,
    protocol: process.env.PROTOCOL,
    host: process.env.HOST,
    port: process.env.PORT,
    digitaltwin_path: process.env.DIGITAL_TWIN_PATH,
    organ_name: process.env.ORGAN_NAME,
    // command
    command_context_name: process.env.COMMAND_CONTEXT_NAME,
    command_category_name: process.env.COMMAND_CATEGORY_NAME,
    command_group_name: process.env.COMMAND_GROUP_NAME,
    // zone
    zone_context_name: process.env.ZONE_CONTEXT_NAME,
    zone_category_name: process.env.ZONE_CATEGORY_NAME,
    zone_group_name: process.env.ZONE_GROUP_NAME,
    // attribute
    attribute_category: process.env.ATTRIBUTE_CATEGORY_NAME,
    endpoint_control_value_name: process.env.ENDPOINT_ATTRIBUTE_NAME,
    init_zone_attribute_name: process.env.INIT_ZONE_ATTRIBUTE,
    attribute_default_value: process.env.DEFAULT_ATTRIBUTE_VALUE,
};
exports.default = env_data;
//# sourceMappingURL=env.js.map