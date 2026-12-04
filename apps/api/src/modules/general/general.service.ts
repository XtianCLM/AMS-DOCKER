import { GetUsersParams, GetBranchParams, CreateBranchPayload, GetCompanyParams, CreateCompanyPayload, CompanyActionPayload, UpdateCommissionTermRule, CreateCommissionTermRule } from "@repo/shared"
import prisma from "../../lib/prisma";
import { Agent } from "http";
import { AgentLevel, AgentStatus } from "../../../generated/prisma";
import { Prisma } from "@prisma/client";
import { OverrideCommissionRulePayload, validateOverrideRulePayload } from "./validation/overrideCommissionRule.validation";
import { AppError } from "../../middleware/appError.middleware";



export const createCommissionTermRuleService =
  async (
    data: CreateCommissionTermRule
  ) => {
    const {
      commissionRuleId,
      minTerm,
      maxTerm,
      minimumAmount,
      additionalAmount,
      isActive,
    } = data;

    return prisma.$transaction(
      async (tx) => {
        // ======================================
        // 1. VALIDATE PARENT COMMISSION RULE
        // ======================================

        const parentRule =
          await tx.commissionRule.findUnique({
            where: {
              id: commissionRuleId,
            },

            select: {
              id: true,
              agentStatus: true,
              isActive: true,
            },
          });

        if (!parentRule) {
          throw new AppError(
            "Commission rule not found.",
            404
          );
        }

        if (!parentRule.isActive) {
          throw new AppError(
            "Cannot create a term rule for an inactive commission rule.",
            400
          );
        }

        // ======================================
        // 2. VALIDATE TERM RANGE
        // ======================================

        if (maxTerm < minTerm) {
          throw new AppError(
            "Maximum term must be greater than or equal to minimum term.",
            400
          );
        }

        // ======================================
        // 3. CHECK OVERLAPPING TERM RULES
        // ======================================

        if (isActive) {
          const overlappingRule =
            await tx.commissionTermRule.findFirst({
              where: {
                commissionRuleId,

                isActive: true,

                minTerm: {
                  lte: maxTerm,
                },

                maxTerm: {
                  gte: minTerm,
                },
              },

              select: {
                id: true,
                minTerm: true,
                maxTerm: true,
              },
            });

          if (overlappingRule) {
            throw new AppError(
              `The selected term range overlaps with an existing rule (${overlappingRule.minTerm} - ${overlappingRule.maxTerm} months).`,
              409
            );
          }
        }

        // ======================================
        // 4. CREATE COMMISSION TERM RULE
        // ======================================

        const createdRule =
          await tx.commissionTermRule.create({
            data: {
              commissionRuleId,

              minTerm,

              maxTerm,

              minimumAmount,

              additionalAmount,

              isActive,
            },
          });

        return createdRule;
      },
      {
        isolationLevel: "Serializable",
      }
    );
  };


export const updateCommissionTermRuleService = async (
  data: UpdateCommissionTermRule
) => {
  const {
    id,
    minTerm,
    maxTerm,
    minimumAmount,
    additionalAmount,
    isActive,
  } = data;

  return prisma.$transaction(
    async (tx) => {
      // ======================================
      // 1. CHECK EXISTING TERM RULE
      // ======================================

      const existingRule =
        await tx.commissionTermRule.findUnique({
          where: {
            id,
          },
        });

      if (!existingRule) {
        throw new AppError(
          "Commission term rule not found.",
          404
        );
      }

      // ======================================
      // 2. VALIDATE TERM RANGE
      // ======================================

      if (maxTerm < minTerm) {
        throw new AppError(
          "Maximum term must be greater than or equal to minimum term.",
          400
        );
      }

      // ======================================
      // 3. CHECK OVERLAPPING TERM RULES
      // ======================================

      if (isActive) {
        const overlappingRule =
          await tx.commissionTermRule.findFirst({
            where: {
              id: {
                not: id,
              },

              commissionRuleId:
                existingRule.commissionRuleId,

              isActive: true,

              minTerm: {
                lte: maxTerm,
              },

              maxTerm: {
                gte: minTerm,
              },
            },

            select: {
              id: true,
              minTerm: true,
              maxTerm: true,
            },
          });

        if (overlappingRule) {
          throw new AppError(
            `The selected term range overlaps with an existing rule (${overlappingRule.minTerm} - ${overlappingRule.maxTerm} months).`,
            409
          );
        }
      }

      // ======================================
      // 4. UPDATE COMMISSION TERM RULE
      // ======================================

      const updatedRule =
        await tx.commissionTermRule.update({
          where: {
            id,
          },

          data: {
            minTerm,

            maxTerm,

            minimumAmount,

            additionalAmount,

            isActive,
          },
        });

      // ======================================
      // 5. RETURN UPDATED RULE
      // ======================================

      return updatedRule;
    },
    {
      isolationLevel: "Serializable",
    }
  );
};



// ==========================================
// DELETE COMMISSION TERM RULE
// ==========================================

export const deleteCommissionTermRuleService =
  async (id: string) => {
    try {
      const deletedRule =
        await prisma.commissionTermRule.delete({
          where: {
            id,
          },
        });

      return deletedRule;

    } catch (error: unknown) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error
      ) {
        // RECORD NOT FOUND

        if (error.code === "P2025") {
          throw new AppError(
            "Commission term rule not found.",
            404
          );
        }

        // FOREIGN KEY CONSTRAINT

        if (error.code === "P2003") {
          throw new AppError(
            "This commission term rule is already referenced by existing records and cannot be deleted. Deactivate it instead.",
            409
          );
        }
      }

      throw error;
    }
  };

export const getCommissionSettingsService =
  async () => {
    const [
      commissionRules,
      overrideRules,
      commissionTermRules,
    ] = await prisma.$transaction([
      // ======================================
      // DIRECT COMMISSION RULES
      // ======================================

      prisma.commissionRule.findMany({
        where: {
          isActive: true,
        },
      }),

      // ======================================
      // OVERRIDE COMMISSION RULES
      // ======================================

      prisma.overrideCommissionRule.findMany({
        where: {
          isActive: true,
        },
      }),

      // ======================================
      // COMMISSION TERM RULES
      // ======================================

      prisma.commissionTermRule.findMany(),
    ]);

    return {
      commissionRules,
      overrideRules,
      commissionTermRules,
    };
  };

export const getAllBranches = async ({
  page = 1,
  limit = 5,
  search,  
}: GetBranchParams) =>{
  const skip = (page - 1 ) * limit;

  const whereCondition = {
    deletedAt: null,
    ...(search && {
      OR:[
        {
          companyName: {
            contains: search,
            mode: "insensitive" as const
          }
        },
        {
          location: {
            contains: search,
            mode: "insensitive" as const
          }
        },
        {
          branchCode: {
            contains: search,
            mode: "insensitive" as const
          }
        },
      ],
    }),
  };

  const [data, total] = await Promise.all([
    prisma.branch.findMany({
      where: whereCondition,
      skip,

      take: limit,

      orderBy: {
        companyName: "asc",
      },

    }),
    prisma.branch.count({
      where: whereCondition,
    }),
  ])
   return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export const getAllCompanies = async ({
  page = 1,
  limit = 5,
  search,  
}: GetCompanyParams) =>{
  const skip = (page - 1 ) * limit;

  const whereCondition = {
    deletedAt: null,
    ...(search && {
      OR:[
        {
          companyName: {
            contains: search,
            mode: "insensitive" as const
          }
        },
        {
          companyCode: {
            contains: search,
            mode: "insensitive" as const
          }
        },
      ],
    }),
  };

  const [data, total] = await Promise.all([
    prisma.company.findMany({
      where: whereCondition,
      skip,

      take: limit,

      orderBy: {
        companyName: "asc",
      },

    }),
    prisma.company.count({
      where: whereCondition,
    }),
  ])
   return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}


export const getCompanyOptionsService =
  async () => {
    return prisma.company.findMany({
      where: {
        deletedAt:
          null,
      },
      orderBy: {
        companyName: "asc",
      },

      select: {
        companyCode: true,
        companyName: true,
      },
    });
  };

export const createCompanyService = 
  async ( 
    payload: 
     CreateCompanyPayload
  ) => {
    const companyCode = 
      payload.companyCode.trim()
      .toUpperCase();
    const companyName = 
      payload.companyName.trim();

    if (!companyCode){
        throw new AppError(
        "Company code is required.",
        400
      );
    }

    const existingCompany =
      await prisma.company.findUnique({
        where: {
          companyCode,
        },

        select: {
          companyCode: true,
        },
      });

    if (existingCompany) {
      throw new AppError(
        "Company code already exists.",
        409
      );
    }

    return prisma.company.create({
      data: {
        companyCode,
        companyName,
        
      },
    });

  }


export const createBranchService =
  async (
    payload:
      CreateBranchPayload
  ) => {
    const branchCode =
      payload.branchCode
        .trim()
        .toUpperCase();

    const companyId =
      payload.companyId.trim();

    const location =
      payload.location.trim();

    if (!branchCode) {
      throw new AppError(
        "Branch code is required.",
        400
      );
    }

    if (!companyId) {
      throw new AppError(
        "Company is required.",
        400
      );
    }

    const company =
      await prisma.company.findUnique({
        where: {
          companyCode: companyId,
        },

        select: {
          companyCode: true,
        },
      });

    if (!company) {
      throw new AppError(
        "Selected company does not exist.",
        404
      );
    }

    const existingBranch =
      await prisma.branch.findUnique({
        where: {
          branchCode,
        },

        select: {
          branchCode: true,
        },
      });

    if (existingBranch) {
      throw new AppError(
        "Branch code already exists.",
        409
      );
    }

    return prisma.branch.create({
      data: {
        branchCode,
        companyId,
        location,
      },

      include: {
        company: {
          select: {
            companyCode: true,
            companyName: true,
          },
        },
      },
    });
  };

export const updateCompanyService =
  async (
    companyCode:string,
    payload: CompanyActionPayload
  ) => {
    const company = 
      await prisma.company.findUnique({
        where:{
          companyCode
        },
      });

    if (!company){
      throw new Error(
        "Company not Found"
      );
    };

    if (
      payload.actionType === "EDIT"
    ) {
      const companyName =
      payload.companyName?.trim();

      if (!companyName) {
        throw new Error(
          "Company name is required."
        );
      }


      return prisma.company.update({
        where:{
          companyCode
        },
        data:{
          companyName
        }
      })
    }
   
    if (
      payload.actionType === "DELETE"
    ) {
      if (company.deletedAt){
        throw new Error(
          "Company is already deleted."
        )
      }

      return prisma.company.update({
        where:{
          companyCode,
        },
        data:{
          deletedAt:
            new Date(),
        },
      });
    }

    throw new Error(
      "Invalid company action."
    );

  }

export const updateBranchService =
  async (
    branchCode: string,
    payload: {
      companyName?: string;
      location?: string | null;
    }
  ) => {

    const branch =
      await prisma.branch.findUnique({
        where: {
          branchCode,
        },
      });

    if (!branch) {
      throw new Error(
        "Branch not found."
      );
    }

    const companyName =
      payload.companyName?.trim();

    if (!companyName) {
      throw new Error(
        "Company name is required."
      );
    }

    return prisma.branch.update({
      where: {
        branchCode,
      },

      data: {
        companyName,

        location:
          payload.location?.trim() ||
          null,
      },
    });
  };


export const DeleteUserService = 
  async (
    userId: number
  )=> {
     return prisma.$transaction(async (tx) => {
    const user = await tx.user.findUnique({
      where: {
        id: userId,
      },
    });

    if (!user) {
      throw new Error("User not found.");
    }

    // Disable login instead of deleting historical identity
    await tx.user.update({
      where: {
        id: userId,
      },
      data: {
        isActive: false,
        updateAt: new Date(),
      },
    });

    return {
      message: "User deactivated successfully.",
    };
  });
  }


export const deleteBranchService =
  async (
    branchCode: string
  ) => {
    const normalizedBranchCode =
      branchCode
        .trim()
        .toUpperCase();

    const branch =
      await prisma.branch.findUnique({
        where: {
          branchCode:
            normalizedBranchCode,
        },

        select: {
          branchCode: true,
          deletedAt: true,
        },
      });

    if (!branch) {
      throw new Error(
        "Branch not found."
      );
    }

    if (branch.deletedAt) {
      throw new Error(
        "Branch is already deleted."
      );
    }

    return prisma.branch.update({
      where: {
        branchCode:
          normalizedBranchCode,
      },

      data: {
        deletedAt:
          new Date(),
      },
    });
  };

export const getAllUsers = async ({
  page= 1,
  limit=5,
  search,
  status,
}:GetUsersParams) => {
    const skip = (page - 1) * limit;
    
    const whereCondition = {
      ...(status && {
        isActive: status === "active",
      }),

      ...(search && {
        OR: [
          {
            name: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
          {
            username: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
          {
            email: {
              contains: search,
              mode: "insensitive" as const,
            },
          },
        ],
      }),
    };

      const [data, total] = await Promise.all([
    prisma.user.findMany({
      where: whereCondition,

      skip,

      take: limit,

      orderBy: {
        createdAt: "desc",
      },


    }),

    prisma.user.count({
      where: whereCondition,
    }),
  ]);

  return {
    data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export const getRolesService = async () => {
    return prisma.role.findMany({
      orderBy:{
        name:"asc"
      },
      select:{
        id:true,
        name: true
      }
    });
}

export const getBranchesService = async () => {
    return prisma.branch.findMany({
        where: {
            deletedAt: null,
        },
        orderBy: {
            branchCode: "asc",
        },
        select: {
            branchCode: true,
            companyName: true,
        },
    });
};



export const searchEligibleAgentsService =
  async (search?: string) => {
    const normalizedSearch =
      search?.trim() ?? "";

    if (normalizedSearch.length < 2) {
      return {
        data: [],
      };
    }

    const excludedStatuses: AgentStatus[] = [
      AgentStatus.REJECTED,
      AgentStatus.PENDING,
      AgentStatus.DROPPED,
      AgentStatus.SUSPENDED,
    ];

    const agents =
      await prisma.agent.findMany({
        where: {
          status: {
            notIn: excludedStatuses,
          },

          OR: [
            {
              agentCode: {
                contains: normalizedSearch,
                mode: "insensitive",
              },
            },
            {
              fullName: {
                contains: normalizedSearch,
                mode: "insensitive",
              },
            },
          ],
        },

        take: 20,

        orderBy: {
          fullName: "asc",
        },

        select: {
          id: true,
          agentCode: true,
          fullName: true,
          level: true,
          status: true,
        },
      });

    return {
      data: agents,
    };
  };





export async function createOverrideCommissionRuleService(
  payload: OverrideCommissionRulePayload
) {
  const validated =
    validateOverrideRulePayload(
      payload
    );

  const existingRule =
    await prisma.overrideCommissionRule.findFirst({
      where: {
        receiverLevel:
          validated.receiverLevel,

        sourceLevel:
          validated.sourceLevel,
      },

      select: {
        id: true,
      },
    });

  if (existingRule) {
    throw new Error(
      "An override rule already exists for these levels."
    );
  }

  return prisma.overrideCommissionRule.create({
    data: {
      receiverLevel:
        validated.receiverLevel,

      sourceLevel:
        validated.sourceLevel,

      amount:
        validated.amount,
    },
  });
}

export async function updateOverrideCommissionRuleService(
  id: string,
  payload: OverrideCommissionRulePayload
) {
  const validated =
    validateOverrideRulePayload(
      payload
    );

  const existingRule =
    await prisma.overrideCommissionRule.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
      },
    });

  if (!existingRule) {
    throw new Error(
      "Override commission rule not found."
    );
  }

  const duplicateRule =
    await prisma.overrideCommissionRule.findFirst({
      where: {
        receiverLevel:
          validated.receiverLevel,

        sourceLevel:
          validated.sourceLevel,

        NOT: {
          id,
        },
      },

      select: {
        id: true,
      },
    });

  if (duplicateRule) {
    throw new Error(
      "Another override rule already exists for these levels."
    );
  }

  return prisma.overrideCommissionRule.update({
    where: {
      id,
    },

    data: {
      receiverLevel:
        validated.receiverLevel,

      sourceLevel:
        validated.sourceLevel,

      amount:
        validated.amount,
    },
  });
}

export async function deleteOverrideCommissionRuleService(
  id: string
) {
  const existingRule =
    await prisma.overrideCommissionRule.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
      },
    });

  if (!existingRule) {
    throw new Error(
      "Override commission rule not found."
    );
  }

  await prisma.overrideCommissionRule.delete({
    where: {
      id,
    },
  });

  return {
    id,
  };
}