"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyToken = void 0;
// utils/verifyToken.ts
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const config_1 = __importDefault(require("../config"));
const verifyToken = (token) => {
    if (!config_1.default.jwt.access_secret) {
        throw new Error("JWT secret is not configured");
    }
    try {
        const decoded = jsonwebtoken_1.default.verify(token, config_1.default.jwt.access_secret);
        // Check for either userId or id field
        if (!decoded.userId && !decoded.id) {
            throw new Error("Token must contain either 'userId' or 'id' field");
        }
        return Object.assign(Object.assign({}, decoded), { userId: decoded.userId || decoded.id });
    }
    catch (error) {
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            throw new Error("Token expired");
        }
        else if (error instanceof jsonwebtoken_1.default.JsonWebTokenError) {
            throw new Error("Invalid token");
        }
        throw error; // Re-throw our custom errors
    }
};
exports.verifyToken = verifyToken;
