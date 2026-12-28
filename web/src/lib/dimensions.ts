import type {
  CheckResult,
  DimensionDefinition,
  DimensionId,
  DimensionResult,
} from "./types";

export const DIMENSIONS: DimensionDefinition[] = [
  {
    id: "readme",
    index: "01",
    name: "README 与展示",
    shortName: "README",
    description: "第一次打开仓库，能不能迅速看懂这是什么、怎么运行。",
  },
  {
    id: "demo",
    index: "02",
    name: "在线演示",
    shortName: "Demo",
    description: "有没有一个能点开的东西，以及它现在是否还活着。",
  },
  {
    id: "repro",
    index: "03",
    name: "可复现性",
    shortName: "Repro",
    description: "别人能不能沿着仓库里的线索把项目装起来。",
  },
  {
    id: "engineering",
    index: "04",
    name: "工程完整度",
    shortName: "Engineering",
    description: "测试、CI、许可证，这些让项目从作业更像工程。",
  },
  {
    id: "history",
    index: "05",
    name: "提交与协作",
    shortName: "History",
    description: "提交记录是不是在讲一个持续迭代的过程。",
  },
  {
    id: "security",
    index: "06",
    name: "安全与密钥",
    shortName: "Security",
    description: "有没有把密钥留在公开仓库里，以及有没有基本防护。",
  },
];

export function getDimension(id: DimensionId): DimensionDefinition {
  const found = DIMENSIONS.find((item) => item.id === id);
  if (!found) {
    throw new Error(`Unknown dimension: ${id}`);
  }
  return found;
}

export function summarizeDimensions(checks: CheckResult[]): DimensionResult[] {
  return DIMENSIONS.map((dimension) => {
    const own = checks.filter((check) => check.dimension === dimension.id);
    const passed = own.filter((check) => check.status === "pass").length;
    const review = own.filter((check) => check.status === "review").length;
    const issue = own.filter((check) => check.status === "issue").length;

    const tone: DimensionResult["tone"] =
      issue > 0 ? "weak" : review > 0 ? "polish" : "ready";
    const label =
      tone === "weak" ? "需要补证" : tone === "polish" ? "只差打磨" : "有据可展示";

    return {
      ...dimension,
      total: own.length,
      passed,
      review,
      issue,
      tone,
      label,
    };
  });
}
