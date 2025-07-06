"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verification = void 0;
const crypto_1 = __importDefault(require("crypto"));
const generateHashedToken = (token) => {
    const hashedToken = crypto_1.default.createHash('sha256').update(token).digest('hex');
    return hashedToken;
};
exports.verification = { generateHashedToken };
