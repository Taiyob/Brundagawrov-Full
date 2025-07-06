import express from "express";
import { PlanController } from "./plan.controller";

const route = express.Router();

route.post("/create", PlanController.createPlanIntoDB);

route.get("/", PlanController.getAllPlanFromDB)

export const PlanRoute = route;
