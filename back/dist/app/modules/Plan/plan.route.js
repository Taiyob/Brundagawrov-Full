"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlanRoute = void 0;
const express_1 = __importDefault(require("express"));
const plan_controller_1 = require("./plan.controller");
const route = express_1.default.Router();
route.post("/create", plan_controller_1.PlanController.createPlanIntoDB);
route.get("/", plan_controller_1.PlanController.getAllPlanFromDB);
exports.PlanRoute = route;
