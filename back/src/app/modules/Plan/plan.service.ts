import prisma from "../../../shared/prisma";

const createPlan = async (payload: any) => {
  const result = await prisma.plan.create({
    data: payload,
  });

  return result;
};

const getAllPlan = async () => {

}

export const PlanService = { createPlan, getAllPlan };
