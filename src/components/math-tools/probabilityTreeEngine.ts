export type GradeMode = "10" | "11" | "12";
export type NumberDisplayMode = "fraction" | "decimal";

export interface Fraction {
  num: bigint;
  den: bigint;
}

export interface ProbNode {
  id: string;
  label: string;
  /** Raw probability string on the incoming edge from parent (e.g. "2/5", "0.4", "0,4"). Ignored on root. */
  probInput: string;
  children: ProbNode[];
}

export type PresetSourceCategory = "exam" | "sgk";

export interface ProbPreset {
  id: string;
  grade: GradeMode;
  sourceCategory: PresetSourceCategory;
  sourceBadge: string;
  title: string;
  subtitle: string;
  problemStatement: string;
  root: ProbNode;
  defaultSelectedLeafIds?: string[];
  defaultBayesOutcomeLabel?: string;
}

// ============================================================
// 1. EXACT BIGINT FRACTION ARITHMETIC
// ============================================================

function absBigInt(v: bigint): bigint {
  return v < 0n ? -v : v;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function createFraction(num: bigint, den: bigint = 1n): Fraction {
  if (den === 0n) {
    throw new Error("Denominator cannot be zero");
  }
  if (num === 0n) {
    return { num: 0n, den: 1n };
  }
  let n = num;
  let d = den;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const g = gcdBigInt(n, d);
  return { num: n / g, den: d / g };
}

export const FRAC_ZERO: Fraction = { num: 0n, den: 1n };
export const FRAC_ONE: Fraction = { num: 1n, den: 1n };

export function addFrac(a: Fraction, b: Fraction): Fraction {
  return createFraction(a.num * b.den + b.num * a.den, a.den * b.den);
}

export function subFrac(a: Fraction, b: Fraction): Fraction {
  return createFraction(a.num * b.den - b.num * a.den, a.den * b.den);
}

export function mulFrac(a: Fraction, b: Fraction): Fraction {
  return createFraction(a.num * b.num, a.den * b.den);
}

export function divFrac(a: Fraction, b: Fraction): Fraction | null {
  if (b.num === 0n) return null;
  return createFraction(a.num * b.den, a.den * b.num);
}

export function eqFrac(a: Fraction, b: Fraction): boolean {
  return a.num * b.den === b.num * a.den;
}

export function isValidProbFrac(f: Fraction | null): f is Fraction {
  if (!f) return false;
  return f.num >= 0n && f.num <= f.den;
}

/**
 * Parses fraction ("2/5"), decimal ("0.4", "0,4"), integer ("1", "0"), or percent ("40%", "2,5%")
 * into an exact reduced BigInt Fraction.
 */
export function parseProbabilityInput(raw: string | number | null | undefined): Fraction | null {
  if (raw === null || raw === undefined) return null;
  const cleaned = String(raw).trim().replace(/\s+/g, "");
  if (!cleaned) return null;

  // Percentage form: e.g. 40% or 2.5% or 2,5%
  if (cleaned.endsWith("%")) {
    const inner = parseProbabilityInput(cleaned.slice(0, -1));
    if (!inner) return null;
    return createFraction(inner.num, inner.den * 100n);
  }

  // Fraction form: a/b (also supports decimals inside numerator/denominator)
  if (cleaned.includes("/")) {
    const parts = cleaned.split("/");
    if (parts.length !== 2) return null;
    const nFrac = parseProbabilityInput(parts[0]);
    const dFrac = parseProbabilityInput(parts[1]);
    if (!nFrac || !dFrac || dFrac.num === 0n) return null;
    return divFrac(nFrac, dFrac);
  }

  // Decimal or integer form: supports both '.' and ','
  const normalized = cleaned.replace(",", ".");
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normalized)) return null;

  const isNeg = normalized.startsWith("-");
  const unsigned = normalized.replace(/^[+-]/, "");
  const dotIdx = unsigned.indexOf(".");

  if (dotIdx === -1) {
    const val = BigInt(unsigned || "0");
    return createFraction(isNeg ? -val : val, 1n);
  }

  const intPart = unsigned.slice(0, dotIdx) || "0";
  const decPart = unsigned.slice(dotIdx + 1);
  const scale = 10n ** BigInt(decPart.length);
  const combined = BigInt(intPart + decPart);
  return createFraction(isNeg ? -combined : combined, scale);
}

export function fractionToNumber(f: Fraction): number {
  // Keep precision even for large BigInt numerators/denominators
  const scaled = (f.num * 100000000n) / f.den;
  return Number(scaled) / 100000000;
}

export function formatDecimalVN(f: Fraction, maxDecimals = 4): string {
  const numVal = fractionToNumber(f);
  if (Number.isInteger(numVal)) return String(numVal);
  // Check if exact decimal up to maxDecimals
  const rounded = Number(numVal.toFixed(maxDecimals));
  const text = String(rounded);
  return text.replace(".", ",");
}

export function formatFractionPlain(f: Fraction | null, mode: NumberDisplayMode = "fraction"): string {
  if (!f) return "?";
  if (mode === "decimal") {
    return formatDecimalVN(f, 4);
  }
  if (f.den === 1n) return f.num.toString();
  return `${f.num.toString()}/${f.den.toString()}`;
}

export function formatFractionLatex(f: Fraction | null, mode: NumberDisplayMode = "fraction"): string {
  if (!f) return "?";
  if (mode === "decimal") {
    const dec = formatDecimalVN(f, 4);
    return dec.replace(",", "{,}");
  }
  if (f.den === 1n) return f.num.toString();
  return `\\frac{${f.num.toString()}}{${f.den.toString()}}`;
}

export function isExactDecimalUpTo(f: Fraction, maxDecimals = 4): boolean {
  let d = f.den;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos++;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives++;
  }
  return d === 1n && Math.max(twos, fives) <= maxDecimals;
}

// ============================================================
// 2. TREE UTILITIES, VALIDATION & COMPLEMENT AUTO-FILL
// ============================================================

let idCounter = 1;
export function genNodeId(prefix = "n"): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function cloneTree(node: ProbNode): ProbNode {
  return {
    id: node.id,
    label: node.label,
    probInput: node.probInput,
    children: node.children.map(cloneTree),
  };
}

export function getTreeDepth(node: ProbNode): number {
  if (!node.children || node.children.length === 0) return 0;
  return 1 + Math.max(...node.children.map(getTreeDepth));
}

export function getAllLeaves(node: ProbNode): ProbNode[] {
  if (!node.children || node.children.length === 0) return [node];
  return node.children.flatMap(getAllLeaves);
}

export function getAllNodeIds(node: ProbNode): string[] {
  return [node.id, ...node.children.flatMap(getAllNodeIds)];
}

export function updateNodeLabel(root: ProbNode, targetId: string, label: string): ProbNode {
  if (root.id === targetId) {
    return { ...root, label };
  }
  return {
    ...root,
    children: root.children.map((c) => updateNodeLabel(c, targetId, label)),
  };
}

/**
 * Updates probability input of targetId. If its parent has EXACTLY 2 children
 * and the new input parses to a valid probability p in [0, 1], automatically
 * fills the sibling with exact complement (1 - p).
 */
export function updateNodeProbability(
  root: ProbNode,
  targetId: string,
  newProbInput: string,
  autoComplement: boolean = true
): ProbNode {
  const idx = root.children.findIndex((c) => c.id === targetId);
  if (idx !== -1) {
    const nextChildren = root.children.map((c, i) =>
      i === idx ? { ...c, probInput: newProbInput } : c
    );
    if (autoComplement && nextChildren.length === 2) {
      const parsed = parseProbabilityInput(newProbInput);
      if (isValidProbFrac(parsed)) {
        const comp = subFrac(FRAC_ONE, parsed);
        const siblingIdx = idx === 0 ? 1 : 0;
        // Preserve decimal formatting style if user typed a clean decimal, else exact fraction
        const prefersDecimal = /[.,]/.test(newProbInput) && !newProbInput.includes("/") && isExactDecimalUpTo(comp, 4);
        const compStr = prefersDecimal
          ? formatDecimalVN(comp, 4).replace(",", newProbInput.includes(",") ? "," : ".")
          : formatFractionPlain(comp, "fraction");
        nextChildren[siblingIdx] = {
          ...nextChildren[siblingIdx],
          probInput: compStr,
        };
      }
    }
    return { ...root, children: nextChildren };
  }

  return {
    ...root,
    children: root.children.map((c) => updateNodeProbability(c, targetId, newProbInput, autoComplement)),
  };
}

export function addChildNode(
  root: ProbNode,
  parentId: string,
  maxDepth = 4,
  currentDepth = 0
): ProbNode {
  if (root.id === parentId) {
    if (currentDepth >= maxDepth) return root;
    const count = root.children.length;
    const defaultLabel = count === 0 ? "A" : count === 1 ? "B" : count === 2 ? "C" : `K${count + 1}`;
    // Compute sensible default probability for new branch
    let defaultProb = "1/2";
    if (count === 0) {
      defaultProb = "1/2";
    } else if (count === 1) {
      const p0 = parseProbabilityInput(root.children[0].probInput);
      if (isValidProbFrac(p0)) {
        defaultProb = formatFractionPlain(subFrac(FRAC_ONE, p0), "fraction");
      }
    } else {
      let sum = FRAC_ZERO;
      let allValid = true;
      for (const ch of root.children) {
        const f = parseProbabilityInput(ch.probInput);
        if (!isValidProbFrac(f)) {
          allValid = false;
          break;
        }
        sum = addFrac(sum, f);
      }
      if (allValid && sum.num <= sum.den) {
        defaultProb = formatFractionPlain(subFrac(FRAC_ONE, sum), "fraction");
      } else {
        defaultProb = "0";
      }
    }

    return {
      ...root,
      children: [
        ...root.children,
        {
          id: genNodeId("node"),
          label: defaultLabel,
          probInput: defaultProb,
          children: [],
        },
      ],
    };
  }
  return {
    ...root,
    children: root.children.map((c) => addChildNode(c, parentId, maxDepth, currentDepth + 1)),
  };
}

export function deleteChildNode(root: ProbNode, targetId: string): ProbNode {
  if (root.id === targetId) return root;
  const filtered = root.children.filter((c) => c.id !== targetId);
  return {
    ...root,
    children: filtered.map((c) => deleteChildNode(c, targetId)),
  };
}

export interface NodeValidationIssue {
  nodeId: string;
  type: "sum_not_one" | "invalid_prob";
  message: string;
  sumFrac?: Fraction;
}

export function validateTreeProbabilities(
  root: ProbNode,
  gradeMode: GradeMode
): Map<string, NodeValidationIssue> {
  const issues = new Map<string, NodeValidationIssue>();
  if (gradeMode === "10") return issues;

  const walk = (node: ProbNode) => {
    if (node.children.length > 0) {
      let sum = FRAC_ZERO;
      let hasInvalidChild = false;
      for (const child of node.children) {
        const parsed = parseProbabilityInput(child.probInput);
        if (!isValidProbFrac(parsed)) {
          hasInvalidChild = true;
          issues.set(child.id, {
            nodeId: child.id,
            type: "invalid_prob",
            message: `Xác suất "${child.probInput || "trống"}" không hợp lệ (cần trong [0; 1])`,
          });
        } else {
          sum = addFrac(sum, parsed);
        }
        walk(child);
      }
      if (!hasInvalidChild && !eqFrac(sum, FRAC_ONE)) {
        issues.set(node.id, {
          nodeId: node.id,
          type: "sum_not_one",
          message: `Tổng nhánh con tại "${node.label}" là ${formatFractionPlain(sum, "fraction")} ≠ 1`,
          sumFrac: sum,
        });
      }
    }
  };

  walk(root);
  return issues;
}

// ============================================================
// 3. PATH COMPUTATION & SVG TREE LAYOUT
// ============================================================

export interface ComputedPath {
  leafId: string;
  nodes: ProbNode[]; // excluding root, ordered level 1 -> leaf
  edgeProbs: (Fraction | null)[];
  pathProb: Fraction | null;
  outcomeCode: string; // e.g., "SSN" or "A1 → B"
  leafLabel: string;
}

export function computeLeafPaths(root: ProbNode): ComputedPath[] {
  const results: ComputedPath[] = [];

  const dfs = (node: ProbNode, pathNodes: ProbNode[], edgeProbs: (Fraction | null)[]) => {
    if (!node.children || node.children.length === 0) {
      let prod: Fraction | null = FRAC_ONE;
      for (const ep of edgeProbs) {
        if (!isValidProbFrac(ep)) {
          prod = null;
          break;
        }
        prod = mulFrac(prod, ep);
      }
      const compactLabels = pathNodes.every((n) => n.label.trim().length <= 2);
      const outcomeCode = compactLabels
        ? pathNodes.map((n) => n.label.trim()).join("")
        : pathNodes.map((n) => n.label.trim()).join(" → ");

      results.push({
        leafId: node.id,
        nodes: pathNodes,
        edgeProbs,
        pathProb: prod,
        outcomeCode,
        leafLabel: node.label.trim(),
      });
      return;
    }

    for (const child of node.children) {
      const ep = parseProbabilityInput(child.probInput);
      dfs(child, [...pathNodes, child], [...edgeProbs, ep]);
    }
  };

  dfs(root, [], []);
  return results;
}

export interface LayoutNode {
  id: string;
  node: ProbNode;
  depth: number;
  x: number;
  y: number;
  isLeaf: boolean;
  parentId: string | null;
  edgeProb: Fraction | null;
  pathProb: Fraction | null;
  outcomeCode: string;
  ancestorIds: string[];
}

export interface LayoutEdge {
  id: string;
  from: LayoutNode;
  to: LayoutNode;
  prob: Fraction | null;
  rawProb: string;
  childIndex: number;
  siblingCount: number;
  labelX: number;
  labelY: number;
}

export interface TreeLayoutResult {
  nodes: LayoutNode[];
  edges: LayoutEdge[];
  width: number;
  height: number;
  maxDepth: number;
  nodeMap: Map<string, LayoutNode>;
}

export function computeTreeLayout(root: ProbNode, gradeMode: GradeMode): TreeLayoutResult {
  const leafPaths = computeLeafPaths(root);
  const pathByLeafId = new Map(leafPaths.map((p) => [p.leafId, p]));
  const leafCount = Math.max(1, leafPaths.length);
  const maxDepth = Math.max(1, getTreeDepth(root));

  const paddingLeft = 92;
  const paddingRight = gradeMode === "10" ? 180 : 210;
  const paddingTop = 58;
  const paddingBottom = 58;
  const levelGapX = maxDepth >= 4 ? 195 : maxDepth === 3 ? 215 : 245;
  const leafGapY = leafCount > 10 ? 58 : leafCount > 6 ? 68 : 82;

  const nodes: LayoutNode[] = [];
  const nodeMap = new Map<string, LayoutNode>();
  let nextLeafIndex = 0;

  const assignPositions = (
    node: ProbNode,
    depth: number,
    parentId: string | null,
    ancestorIds: string[],
    runningProb: Fraction | null
  ): LayoutNode => {
    const x = paddingLeft + depth * levelGapX;
    const isLeaf = !node.children || node.children.length === 0;
    const edgeProb = depth === 0 ? null : parseProbabilityInput(node.probInput);
    const nextPathProb =
      depth === 0
        ? FRAC_ONE
        : runningProb && isValidProbFrac(edgeProb)
          ? mulFrac(runningProb, edgeProb)
          : null;

    let y = paddingTop;
    if (isLeaf) {
      y = paddingTop + nextLeafIndex * leafGapY;
      nextLeafIndex += 1;
    } else {
      const childLayouts = node.children.map((ch) =>
        assignPositions(ch, depth + 1, node.id, [...ancestorIds, node.id], nextPathProb)
      );
      y = (childLayouts[0].y + childLayouts[childLayouts.length - 1].y) / 2;
    }

    const leafInfo = isLeaf ? pathByLeafId.get(node.id) : undefined;
    const layoutNode: LayoutNode = {
      id: node.id,
      node,
      depth,
      x,
      y,
      isLeaf,
      parentId,
      edgeProb,
      pathProb: isLeaf ? (leafInfo?.pathProb ?? nextPathProb) : nextPathProb,
      outcomeCode: leafInfo?.outcomeCode ?? node.label,
      ancestorIds,
    };

    nodes.push(layoutNode);
    nodeMap.set(node.id, layoutNode);
    return layoutNode;
  };

  assignPositions(root, 0, null, [], FRAC_ONE);

  const edges: LayoutEdge[] = [];
  for (const lNode of nodes) {
    if (!lNode.node.children.length) continue;
    const count = lNode.node.children.length;
    lNode.node.children.forEach((child, idx) => {
      const to = nodeMap.get(child.id);
      if (!to) return;
      // Place probability pill slightly closer to target (t = 0.56) and offset perpendicularly so it never covers the curve
      const t = 0.54;
      const startX = lNode.x + 28;
      const endX = to.x - 28;
      const cp1x = startX + (endX - startX) * 0.45;
      const cp2x = startX + (endX - startX) * 0.55;
      const mt = 1 - t;
      const curveX =
        mt * mt * mt * startX +
        3 * mt * mt * t * cp1x +
        3 * mt * t * t * cp2x +
        t * t * t * endX;
      const curveY =
        mt * mt * mt * lNode.y +
        3 * mt * mt * t * lNode.y +
        3 * mt * t * t * to.y +
        t * t * t * to.y;

      const dy = to.y - lNode.y;
      // Offset upward for upper branches, downward for lower branches, upward for horizontal
      const yOffset = dy < -4 ? -15 : dy > 4 ? 16 : -15;

      edges.push({
        id: `${lNode.id}__${to.id}`,
        from: lNode,
        to,
        prob: to.edgeProb,
        rawProb: to.node.probInput,
        childIndex: idx,
        siblingCount: count,
        labelX: curveX,
        labelY: curveY + yOffset,
      });
    });
  }

  const width = paddingLeft + maxDepth * levelGapX + paddingRight;
  const height = Math.max(260, paddingTop + (leafCount - 1) * leafGapY + paddingBottom);

  return { nodes, edges, width, height, maxDepth, nodeMap };
}

// ============================================================
// 4. STANDARD GDPT 2018 PRESETS (GRADES 10, 11, 12)
// ============================================================

export const PROBABILITY_PRESETS: ProbPreset[] = [
  // ==========================================================
  // LỚP 10: ĐẾM & XÁC SUẤT CỔ ĐIỂN (SGK & ĐỀ THI)
  // ==========================================================
  {
    id: "g10_coin_3",
    grade: "10",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 10 KNTT · Ví dụ",
    title: "Tung đồng xu cân đối 3 lần",
    subtitle: "Không gian mẫu 8 phần tử (S: Sấp, N: Ngửa) — Đúng 2 mặt sấp",
    problemStatement:
      "Tung một đồng xu cân đối và đồng chất liên tiếp $3$ lần. Gọi $A$ là biến cố \"Có đúng $2$ lần xuất hiện mặt sấp\". Tính $P(A)$.",
    root: {
      id: "r_coin3",
      label: "Bắt đầu",
      probInput: "",
      children: [
        {
          id: "c_s",
          label: "S",
          probInput: "1/2",
          children: [
            {
              id: "c_ss",
              label: "S",
              probInput: "1/2",
              children: [
                { id: "c_sss", label: "S", probInput: "1/2", children: [] },
                { id: "c_ssn", label: "N", probInput: "1/2", children: [] },
              ],
            },
            {
              id: "c_sn",
              label: "N",
              probInput: "1/2",
              children: [
                { id: "c_sns", label: "S", probInput: "1/2", children: [] },
                { id: "c_snn", label: "N", probInput: "1/2", children: [] },
              ],
            },
          ],
        },
        {
          id: "c_n",
          label: "N",
          probInput: "1/2",
          children: [
            {
              id: "c_ns",
              label: "S",
              probInput: "1/2",
              children: [
                { id: "c_nss", label: "S", probInput: "1/2", children: [] },
                { id: "c_nsn", label: "N", probInput: "1/2", children: [] },
              ],
            },
            {
              id: "c_nn",
              label: "N",
              probInput: "1/2",
              children: [
                { id: "c_nns", label: "S", probInput: "1/2", children: [] },
                { id: "c_nnn", label: "N", probInput: "1/2", children: [] },
              ],
            },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["c_ssn", "c_sns", "c_nss"],
  },
  {
    id: "g10_exam2025_tf3",
    grade: "10",
    sourceCategory: "exam",
    sourceBadge: "Đề thử TN THPT 2025–2026 · Dạng Đúng/Sai",
    title: "Đánh dấu ngẫu nhiên 3 ý Đúng/Sai",
    subtitle: "8 kịch bản Đ/S — Biến cố trả lời đúng ít nhất 2 ý",
    problemStatement:
      "Một học sinh chọn ngẫu nhiên Đúng (Đ) hoặc Sai (S) cho $3$ mệnh đề liên tiếp trong câu hỏi trắc nghiệm Đúng/Sai. Tính xác suất để học sinh đó trả lời đúng ít nhất $2$ mệnh đề.",
    root: {
      id: "r_tf3",
      label: "3 ý Đ/S",
      probInput: "",
      children: [
        {
          id: "tf_d",
          label: "Đ",
          probInput: "1/2",
          children: [
            {
              id: "tf_dd",
              label: "Đ",
              probInput: "1/2",
              children: [
                { id: "tf_ddd", label: "Đ", probInput: "1/2", children: [] },
                { id: "tf_dds", label: "S", probInput: "1/2", children: [] },
              ],
            },
            {
              id: "tf_ds",
              label: "S",
              probInput: "1/2",
              children: [
                { id: "tf_dsd", label: "Đ", probInput: "1/2", children: [] },
                { id: "tf_dss", label: "S", probInput: "1/2", children: [] },
              ],
            },
          ],
        },
        {
          id: "tf_s",
          label: "S",
          probInput: "1/2",
          children: [
            {
              id: "tf_sd",
              label: "Đ",
              probInput: "1/2",
              children: [
                { id: "tf_sdd", label: "Đ", probInput: "1/2", children: [] },
                { id: "tf_sds", label: "S", probInput: "1/2", children: [] },
              ],
            },
            {
              id: "tf_ss",
              label: "S",
              probInput: "1/2",
              children: [
                { id: "tf_ssd", label: "Đ", probInput: "1/2", children: [] },
                { id: "tf_sss", label: "S", probInput: "1/2", children: [] },
              ],
            },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["tf_ddd", "tf_dds", "tf_dsd", "tf_sdd"],
  },
  {
    id: "g10_coin_dice",
    grade: "10",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 10 CTST · Luyện tập",
    title: "Tung đồng xu & Rút thẻ {1, 2, 3}",
    subtitle: "Sơ đồ cây 2 tầng (6 kết quả) — Mặt Sấp & số lẻ",
    problemStatement:
      "Tung $1$ đồng xu cân đối (S/N) rồi rút ngẫu nhiên $1$ thẻ từ hộp có $3$ thẻ ghi số $1, 2, 3$. Gọi $A$ là biến cố \"Đồng xu ra mặt Sấp và thẻ ghi số lẻ\". Tính $P(A)$.",
    root: {
      id: "r_cd",
      label: "Bắt đầu",
      probInput: "",
      children: [
        {
          id: "cd_s",
          label: "S",
          probInput: "1/2",
          children: [
            { id: "cd_s1", label: "1", probInput: "1/3", children: [] },
            { id: "cd_s2", label: "2", probInput: "1/3", children: [] },
            { id: "cd_s3", label: "3", probInput: "1/3", children: [] },
          ],
        },
        {
          id: "cd_n",
          label: "N",
          probInput: "1/2",
          children: [
            { id: "cd_n1", label: "1", probInput: "1/3", children: [] },
            { id: "cd_n2", label: "2", probInput: "1/3", children: [] },
            { id: "cd_n3", label: "3", probInput: "1/3", children: [] },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["cd_s1", "cd_s3"],
  },
  {
    id: "g10_cards_4_no_replace",
    grade: "10",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 10 Cánh Diều · Bài tập",
    title: "Rút 2 thẻ không hoàn lại từ {1, 2, 3, 4}",
    subtitle: "Không gian mẫu 12 cặp số — Tổng hai số ghi trên thẻ là số lẻ",
    problemStatement:
      "Một hộp có $4$ chiếc thẻ cùng loại ghi các số $1, 2, 3, 4$. Rút lần lượt từng thẻ không hoàn lại $2$ lần. Tính xác suất của biến cố $A$: \"Tổng hai số trên hai thẻ rút ra là số lẻ\".",
    root: {
      id: "r_c4",
      label: "Hộp {1,2,3,4}",
      probInput: "",
      children: [
        {
          id: "c4_1",
          label: "1",
          probInput: "1/4",
          children: [
            { id: "c4_12", label: "2", probInput: "1/3", children: [] },
            { id: "c4_13", label: "3", probInput: "1/3", children: [] },
            { id: "c4_14", label: "4", probInput: "1/3", children: [] },
          ],
        },
        {
          id: "c4_2",
          label: "2",
          probInput: "1/4",
          children: [
            { id: "c4_21", label: "1", probInput: "1/3", children: [] },
            { id: "c4_23", label: "3", probInput: "1/3", children: [] },
            { id: "c4_24", label: "4", probInput: "1/3", children: [] },
          ],
        },
        {
          id: "c4_3",
          label: "3",
          probInput: "1/4",
          children: [
            { id: "c4_31", label: "1", probInput: "1/3", children: [] },
            { id: "c4_32", label: "2", probInput: "1/3", children: [] },
            { id: "c4_34", label: "4", probInput: "1/3", children: [] },
          ],
        },
        {
          id: "c4_4",
          label: "4",
          probInput: "1/4",
          children: [
            { id: "c4_41", label: "1", probInput: "1/3", children: [] },
            { id: "c4_42", label: "2", probInput: "1/3", children: [] },
            { id: "c4_43", label: "3", probInput: "1/3", children: [] },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["c4_12", "c4_14", "c4_21", "c4_23", "c4_32", "c4_34", "c4_41", "c4_43"],
  },

  // ==========================================================
  // LỚP 11: QUY TẮC CỘNG, NHÂN & BIẾN CỐ ĐỘC LẬP (SGK & ĐỀ THI)
  // ==========================================================
  {
    id: "g11_shooters",
    grade: "11",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 11 KNTT · Ví dụ",
    title: "Hai xạ thủ bắn bia độc lập",
    subtitle: "Quy tắc nhân & cộng — Xác suất trúng 0,7 và 0,8",
    problemStatement:
      "Hai xạ thủ cùng bắn độc lập vào một mục tiêu. Xác suất bắn trúng của xạ thủ thứ nhất là $0,7$, của xạ thủ thứ hai là $0,8$. Tính xác suất để có đúng một xạ thủ bắn trúng mục tiêu.",
    root: {
      id: "r_sh",
      label: "Bắn bia",
      probInput: "",
      children: [
        {
          id: "sh_a",
          label: "A (Trúng 1)",
          probInput: "7/10",
          children: [
            { id: "sh_ab", label: "B (Trúng 2)", probInput: "4/5", children: [] },
            { id: "sh_anb", label: "B̄ (Trượt 2)", probInput: "1/5", children: [] },
          ],
        },
        {
          id: "sh_na",
          label: "Ā (Trượt 1)",
          probInput: "3/10",
          children: [
            { id: "sh_nab", label: "B (Trúng 2)", probInput: "4/5", children: [] },
            { id: "sh_nanb", label: "B̄ (Trượt 2)", probInput: "1/5", children: [] },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["sh_anb", "sh_nab"],
  },
  {
    id: "g11_exam2024_two_boxes",
    grade: "11",
    sourceCategory: "exam",
    sourceBadge: "Đề TN THPT 2024 · Phát triển",
    title: "Lấy 1 bi từ mỗi hộp (2 hộp độc lập)",
    subtitle: "Hộp I (4Đ, 6X), Hộp II (5Đ, 3X) — Xác suất 2 bi cùng màu",
    problemStatement:
      "Hộp I chứa $4$ bi đỏ và $6$ bi xanh; Hộp II chứa $5$ bi đỏ và $3$ bi xanh. Lấy ngẫu nhiên từ mỗi hộp $1$ viên bi. Tính xác suất để $2$ viên bi lấy ra cùng màu.",
    root: {
      id: "r_2box11",
      label: "2 Hộp bi",
      probInput: "",
      children: [
        {
          id: "b11_d",
          label: "Hộp I: Đỏ",
          probInput: "2/5",
          children: [
            { id: "b11_dd", label: "Hộp II: Đỏ", probInput: "5/8", children: [] },
            { id: "b11_dx", label: "Hộp II: Xanh", probInput: "3/8", children: [] },
          ],
        },
        {
          id: "b11_x",
          label: "Hộp I: Xanh",
          probInput: "3/5",
          children: [
            { id: "b11_xd", label: "Hộp II: Đỏ", probInput: "5/8", children: [] },
            { id: "b11_xx", label: "Hộp II: Xanh", probInput: "3/8", children: [] },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["b11_dd", "b11_xx"],
  },
  {
    id: "g11_exam2025_3engines",
    grade: "11",
    sourceCategory: "exam",
    sourceBadge: "Đề thử TN THPT 2025–2026 · Sở GD&ĐT",
    title: "3 động cơ / hệ thống hoạt động độc lập",
    subtitle: "Xác suất hoạt động tốt 0,9; 0,8; 0,7 — Có đúng 2 động cơ tốt",
    problemStatement:
      "Một thiết bị gồm $3$ động cơ hoạt động độc lập nhau. Xác suất để các động cơ I, II, III hoạt động tốt trong một ngày lần lượt là $0,9$; $0,8$ và $0,7$. Tính xác suất để có đúng $2$ động cơ hoạt động tốt.",
    root: {
      id: "r_eng3",
      label: "3 Động cơ",
      probInput: "",
      children: [
        {
          id: "e_t",
          label: "ĐC1: Tốt",
          probInput: "9/10",
          children: [
            {
              id: "e_tt",
              label: "ĐC2: Tốt",
              probInput: "4/5",
              children: [
                { id: "e_ttt", label: "ĐC3: Tốt", probInput: "7/10", children: [] },
                { id: "e_tth", label: "ĐC3: Hỏng", probInput: "3/10", children: [] },
              ],
            },
            {
              id: "e_th",
              label: "ĐC2: Hỏng",
              probInput: "1/5",
              children: [
                { id: "e_tht", label: "ĐC3: Tốt", probInput: "7/10", children: [] },
                { id: "e_thh", label: "ĐC3: Hỏng", probInput: "3/10", children: [] },
              ],
            },
          ],
        },
        {
          id: "e_h",
          label: "ĐC1: Hỏng",
          probInput: "1/10",
          children: [
            {
              id: "e_ht",
              label: "ĐC2: Tốt",
              probInput: "4/5",
              children: [
                { id: "e_htt", label: "ĐC3: Tốt", probInput: "7/10", children: [] },
                { id: "e_hth", label: "ĐC3: Hỏng", probInput: "3/10", children: [] },
              ],
            },
            {
              id: "e_hh",
              label: "ĐC2: Hỏng",
              probInput: "1/5",
              children: [
                { id: "e_hht", label: "ĐC3: Tốt", probInput: "7/10", children: [] },
                { id: "e_hhh", label: "ĐC3: Hỏng", probInput: "3/10", children: [] },
              ],
            },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["e_tth", "e_tht", "e_htt"],
  },
  {
    id: "g11_balls_no_replace",
    grade: "11",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 11 CTST · Luyện tập",
    title: "Rút 2 viên bi không hoàn lại (5Đ, 3X)",
    subtitle: "Xác suất lấy được 2 viên bi khác màu",
    problemStatement:
      "Một hộp có $5$ viên bi đỏ và $3$ viên bi xanh. Lấy ngẫu nhiên lần lượt từng viên bi không hoàn lại $2$ lần. Tính xác suất lấy được $2$ viên bi khác màu.",
    root: {
      id: "r_ball",
      label: "Hộp (5Đ, 3X)",
      probInput: "",
      children: [
        {
          id: "b_d",
          label: "Đỏ (L1)",
          probInput: "5/8",
          children: [
            { id: "b_dd", label: "Đỏ (L2)", probInput: "4/7", children: [] },
            { id: "b_dx", label: "Xanh (L2)", probInput: "3/7", children: [] },
          ],
        },
        {
          id: "b_x",
          label: "Xanh (L1)",
          probInput: "3/8",
          children: [
            { id: "b_xd", label: "Đỏ (L2)", probInput: "5/7", children: [] },
            { id: "b_xx", label: "Xanh (L2)", probInput: "2/7", children: [] },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["b_dx", "b_xd"],
  },
  {
    id: "g11_patients_cd",
    grade: "11",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 11 Cánh Diều · Bài tập",
    title: "Hai bệnh nhân điều trị độc lập",
    subtitle: "Xác suất khỏi bệnh 0,8 và 0,9 — Ít nhất 1 người khỏi",
    problemStatement:
      "Hai bệnh nhân $X$ và $Y$ cùng điều trị một loại bệnh một cách độc lập. Xác suất khỏi bệnh của $X$ là $0,8$ và của $Y$ là $0,9$. Tính xác suất để có ít nhất một người khỏi bệnh.",
    root: {
      id: "r_pat",
      label: "Điều trị",
      probInput: "",
      children: [
        {
          id: "p_xk",
          label: "X: Khỏi",
          probInput: "4/5",
          children: [
            { id: "p_xkyk", label: "Y: Khỏi", probInput: "9/10", children: [] },
            { id: "p_xkyn", label: "Y: Chưa khỏi", probInput: "1/10", children: [] },
          ],
        },
        {
          id: "p_xn",
          label: "X: Chưa khỏi",
          probInput: "1/5",
          children: [
            { id: "p_xnyk", label: "Y: Khỏi", probInput: "9/10", children: [] },
            { id: "p_xnyn", label: "Y: Chưa khỏi", probInput: "1/10", children: [] },
          ],
        },
      ],
    },
    defaultSelectedLeafIds: ["p_xkyk", "p_xkyn", "p_xnyk"],
  },

  // ==========================================================
  // LỚP 12: XÁC SUẤT CÓ ĐIỀU KIỆN, TOÀN PHẦN & BAYES (ĐỀ BỘ/SỞ 2024–2026 & SGK)
  // ==========================================================
  {
    id: "g12_medical_test",
    grade: "12",
    sourceCategory: "exam",
    sourceBadge: "Đề MH TN THPT 2025 · Bộ GD&ĐT",
    title: "Xét nghiệm y tế dương tính giả (Bayes)",
    subtitle: "Tỷ lệ bệnh 1%; Dương tính thật 95%; Dương tính giả 5%",
    problemStatement:
      "Tỷ lệ mắc một loại bệnh $A$ trong cộng đồng là $1\\%$. Một xét nghiệm cho kết quả dương tính ($B$) với xác suất $95\\%$ nếu người đó thực sự mắc bệnh, và cho kết quả dương tính giả với xác suất $5\\%$ nếu người đó không mắc bệnh. Chọn ngẫu nhiên một người đi xét nghiệm thấy kết quả dương tính. Tính $P(B)$ và xác suất người đó thực sự mắc bệnh $P(A \\mid B)$.",
    root: {
      id: "r_med",
      label: "Cộng đồng",
      probInput: "",
      children: [
        {
          id: "m_b",
          label: "Mắc bệnh (A)",
          probInput: "1/100",
          children: [
            { id: "m_bp", label: "Dương tính (+)", probInput: "95/100", children: [] },
            { id: "m_bn", label: "Âm tính (-)", probInput: "5/100", children: [] },
          ],
        },
        {
          id: "m_nb",
          label: "Không bệnh (Ā)",
          probInput: "99/100",
          children: [
            { id: "m_nbp", label: "Dương tính (+)", probInput: "5/100", children: [] },
            { id: "m_nbn", label: "Âm tính (-)", probInput: "95/100", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Dương tính (+)",
  },
  {
    id: "g12_exam2025_transfer_ball",
    grade: "12",
    sourceCategory: "exam",
    sourceBadge: "Đề TN THPT 2025 · Dạng chuyển bi",
    title: "Chuyển 1 bi từ Hộp I sang Hộp II rồi rút bi",
    subtitle: "Hộp I (4Đ, 6X) → Hộp II (5Đ, 5X) — Toàn phần & Bayes",
    problemStatement:
      "Có hai hộp bi: Hộp I có $4$ bi đỏ và $6$ bi xanh; Hộp II có $5$ bi đỏ và $5$ bi xanh. Lấy ngẫu nhiên $1$ viên bi từ Hộp I bỏ sang Hộp II, sau đó lấy ngẫu nhiên $1$ viên bi từ Hộp II. Tính xác suất viên bi lấy ra từ Hộp II là bi đỏ và xác suất viên bi chuyển sang là bi đỏ biết lần sau lấy được bi đỏ.",
    root: {
      id: "r_tr25",
      label: "Chuyển bi I→II",
      probInput: "",
      children: [
        {
          id: "tr_d",
          label: "Chuyển Đỏ (A)",
          probInput: "2/5",
          children: [
            { id: "tr_dd", label: "Hộp II: Đỏ (B)", probInput: "6/11", children: [] },
            { id: "tr_dx", label: "Hộp II: Xanh (B̄)", probInput: "5/11", children: [] },
          ],
        },
        {
          id: "tr_x",
          label: "Chuyển Xanh (Ā)",
          probInput: "3/5",
          children: [
            { id: "tr_xd", label: "Hộp II: Đỏ (B)", probInput: "5/11", children: [] },
            { id: "tr_xx", label: "Hộp II: Xanh (B̄)", probInput: "6/11", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Hộp II: Đỏ (B)",
  },
  {
    id: "g12_factory_qa",
    grade: "12",
    sourceCategory: "exam",
    sourceBadge: "Đề thử TN THPT 2026 · Sở GD Hà Nội",
    title: "Kiểm tra sản phẩm 2 phân xưởng",
    subtitle: "PX I: 60% (2% phế phẩm) — PX II: 40% (3% phế phẩm)",
    problemStatement:
      "Một nhà máy có $2$ phân xưởng sản xuất cùng một loại sản phẩm. Phân xưởng I sản xuất $60\\%$ tổng sản lượng với tỷ lệ phế phẩm $2\\%$; phân xưởng II sản xuất $40\\%$ tổng sản lượng với tỷ lệ phế phẩm $3\\%$. Lấy ngẫu nhiên $1$ sản phẩm. Tính xác suất lấy phải phế phẩm và xác suất để phế phẩm đó do phân xưởng I sản xuất.",
    root: {
      id: "r_fac",
      label: "Nhà máy",
      probInput: "",
      children: [
        {
          id: "f_1",
          label: "PX I (A₁)",
          probInput: "3/5",
          children: [
            { id: "f_1p", label: "Phế phẩm (B)", probInput: "2/100", children: [] },
            { id: "f_1c", label: "Chính phẩm (B̄)", probInput: "98/100", children: [] },
          ],
        },
        {
          id: "f_2",
          label: "PX II (A₂)",
          probInput: "2/5",
          children: [
            { id: "f_2p", label: "Phế phẩm (B)", probInput: "3/100", children: [] },
            { id: "f_2c", label: "Chính phẩm (B̄)", probInput: "97/100", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Phế phẩm (B)",
  },
  {
    id: "g12_exam2026_3factories",
    grade: "12",
    sourceCategory: "exam",
    sourceBadge: "Đề thử TN THPT 2026 · Sở GD TP.HCM",
    title: "3 dây chuyền sản xuất (Bayes 3 nhánh)",
    subtitle: "A: 25% (4% lỗi) · B: 35% (6% lỗi) · C: 40% (5% lỗi)",
    problemStatement:
      "Một công ty có $3$ phân xưởng $A, B, C$ lần lượt đóng góp $25\\%$, $35\\%$ và $40\\%$ tổng sản lượng, với tỷ lệ sản phẩm lỗi tương ứng là $4\\%$, $6\\%$ và $5\\%$. Lấy ngẫu nhiên một sản phẩm thấy bị lỗi. Tính xác suất toàn phần sản phẩm bị lỗi và xác suất sản phẩm lỗi đó do từng phân xưởng sản xuất.",
    root: {
      id: "r_fac3",
      label: "3 Phân xưởng",
      probInput: "",
      children: [
        {
          id: "f3_a",
          label: "PX A (25%)",
          probInput: "1/4",
          children: [
            { id: "f3_al", label: "Sản phẩm lỗi", probInput: "4/100", children: [] },
            { id: "f3_ad", label: "Đạt chuẩn", probInput: "96/100", children: [] },
          ],
        },
        {
          id: "f3_b",
          label: "PX B (35%)",
          probInput: "7/20",
          children: [
            { id: "f3_bl", label: "Sản phẩm lỗi", probInput: "6/100", children: [] },
            { id: "f3_bd", label: "Đạt chuẩn", probInput: "94/100", children: [] },
          ],
        },
        {
          id: "f3_c",
          label: "PX C (40%)",
          probInput: "2/5",
          children: [
            { id: "f3_cl", label: "Sản phẩm lỗi", probInput: "5/100", children: [] },
            { id: "f3_cd", label: "Đạt chuẩn", probInput: "95/100", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Sản phẩm lỗi",
  },
  {
    id: "g12_exam2026_spam_ai",
    grade: "12",
    sourceCategory: "exam",
    sourceBadge: "Đề thử TN THPT 2026 · Chuyên & Thực tiễn",
    title: "Bộ lọc AI phát hiện Email rác (Spam)",
    subtitle: "30% là Spam · Lọc đúng 95% Spam · Gắn nhầm 4% thư thường",
    problemStatement:
      "Trong hộp thư đến, có $30\\%$ là thư rác (Spam). Bộ lọc AI nhận diện và gắn cờ Spam cho $95\\%$ số thư rác, nhưng cũng gắn cờ nhầm cho $4\\%$ số thư thường. Chọn ngẫu nhiên một email bị gắn cờ Spam. Tính xác suất để email đó thực sự là thư rác.",
    root: {
      id: "r_spam",
      label: "Hộp thư Email",
      probInput: "",
      children: [
        {
          id: "sp_s",
          label: "Thư rác (S)",
          probInput: "3/10",
          children: [
            { id: "sp_sf", label: "Bị gắn cờ Spam", probInput: "19/20", children: [] },
            { id: "sp_sn", label: "Không gắn cờ", probInput: "1/20", children: [] },
          ],
        },
        {
          id: "sp_n",
          label: "Thư thường (S̄)",
          probInput: "7/10",
          children: [
            { id: "sp_nf", label: "Bị gắn cờ Spam", probInput: "1/25", children: [] },
            { id: "sp_nn", label: "Không gắn cờ", probInput: "24/25", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Bị gắn cờ Spam",
  },
  {
    id: "g12_exam2024_pick_box",
    grade: "12",
    sourceCategory: "exam",
    sourceBadge: "Đề TN THPT 2024 · Vận dụng chuẩn hóa",
    title: "Chọn ngẫu nhiên 1 trong 2 hộp sản phẩm",
    subtitle: "Hộp I (7 CP, 3 PP) · Hộp II (8 CP, 2 PP) — Bayes hậu nghiệm",
    problemStatement:
      "Có hai hộp đựng sản phẩm: Hộp I có $7$ chính phẩm, $3$ phế phẩm; Hộp II có $8$ chính phẩm, $2$ phế phẩm. Chọn ngẫu nhiên một hộp rồi lấy ngẫu nhiên $1$ sản phẩm từ hộp đó. Tính xác suất lấy được chính phẩm và xác suất sản phẩm đó thuộc Hộp II biết nó là chính phẩm.",
    root: {
      id: "r_bx24",
      label: "Chọn 1 hộp",
      probInput: "",
      children: [
        {
          id: "bx_1",
          label: "Hộp I (A₁)",
          probInput: "1/2",
          children: [
            { id: "bx_1c", label: "Chính phẩm", probInput: "7/10", children: [] },
            { id: "bx_1p", label: "Phế phẩm", probInput: "3/10", children: [] },
          ],
        },
        {
          id: "bx_2",
          label: "Hộp II (A₂)",
          probInput: "1/2",
          children: [
            { id: "bx_2c", label: "Chính phẩm", probInput: "4/5", children: [] },
            { id: "bx_2p", label: "Phế phẩm", probInput: "1/5", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Chính phẩm",
  },
  {
    id: "g12_sgk_kntt_rain",
    grade: "12",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 12 KNTT · Ví dụ & Luyện tập",
    title: "Trời mưa và khả năng đi làm muộn",
    subtitle: "P(Mưa) = 0,3 · P(Muộn|Mưa) = 0,4 · P(Muộn|Không mưa) = 0,1",
    problemStatement:
      "Xác suất một ngày có trời mưa là $0,3$. Nếu trời mưa, xác suất ông An đi làm muộn là $0,4$; nếu trời không mưa, xác suất ông An đi làm muộn là $0,1$. Tính xác suất ông An đi làm muộn trong một ngày bất kỳ và tính xác suất trời mưa biết hôm đó ông An đi làm muộn.",
    root: {
      id: "r_rain",
      label: "Thời tiết",
      probInput: "",
      children: [
        {
          id: "rn_m",
          label: "Trời mưa (M)",
          probInput: "3/10",
          children: [
            { id: "rn_ml", label: "Đi muộn (B)", probInput: "2/5", children: [] },
            { id: "rn_mo", label: "Đúng giờ (B̄)", probInput: "3/5", children: [] },
          ],
        },
        {
          id: "rn_k",
          label: "Không mưa (M̄)",
          probInput: "7/10",
          children: [
            { id: "rn_kl", label: "Đi muộn (B)", probInput: "1/10", children: [] },
            { id: "rn_ko", label: "Đúng giờ (B̄)", probInput: "9/10", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Đi muộn (B)",
  },
  {
    id: "g12_sgk_ctst_students",
    grade: "12",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 12 CTST · Bài tập",
    title: "Tỷ lệ học sinh Nam/Nữ yêu thích môn Toán",
    subtitle: "40% Nam (70% thích Toán) · 60% Nữ (50% thích Toán)",
    problemStatement:
      "Một lớp học có $40\\%$ học sinh là nam và $60\\%$ học sinh là nữ. Tỷ lệ học sinh yêu thích môn Toán ở nhóm nam là $70\\%$ và ở nhóm nữ là $50\\%$. Chọn ngẫu nhiên một học sinh của lớp. Tính xác suất học sinh đó thích môn Toán và xác suất học sinh đó là nữ biết em ấy thích môn Toán.",
    root: {
      id: "r_stu",
      label: "Lớp học",
      probInput: "",
      children: [
        {
          id: "st_nam",
          label: "Nam (A₁)",
          probInput: "2/5",
          children: [
            { id: "st_nam_y", label: "Thích Toán (B)", probInput: "7/10", children: [] },
            { id: "st_nam_n", label: "Không thích", probInput: "3/10", children: [] },
          ],
        },
        {
          id: "st_nu",
          label: "Nữ (A₂)",
          probInput: "3/5",
          children: [
            { id: "st_nu_y", label: "Thích Toán (B)", probInput: "1/2", children: [] },
            { id: "st_nu_n", label: "Không thích", probInput: "1/2", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Thích Toán (B)",
  },
  {
    id: "g12_sgk_cd_mcq_guess",
    grade: "12",
    sourceCategory: "sgk",
    sourceBadge: "SGK Toán 12 Cánh Diều · Bài tập",
    title: "Trả lời trắc nghiệm: Biết bài hay Đoán mò?",
    subtitle: "75% biết chắc đáp án · 25% đoán ngẫu nhiên 4 phương án",
    problemStatement:
      "Khi làm một câu hỏi trắc nghiệm $4$ phương án (chỉ có $1$ phương án đúng), xác suất thí sinh biết chắc đáp án là $75\\%$, còn lại $25\\%$ thí sinh chọn ngẫu nhiên một phương án. Biết thí sinh đã trả lời đúng câu hỏi đó, tính xác suất để thí sinh thực sự biết đáp án.",
    root: {
      id: "r_mcq",
      label: "Trắc nghiệm",
      probInput: "",
      children: [
        {
          id: "mq_k",
          label: "Biết bài (A)",
          probInput: "3/4",
          children: [
            { id: "mq_kd", label: "Trả lời đúng", probInput: "1", children: [] },
            { id: "mq_ks", label: "Trả lời sai", probInput: "0", children: [] },
          ],
        },
        {
          id: "mq_g",
          label: "Đoán mò (Ā)",
          probInput: "1/4",
          children: [
            { id: "mq_gd", label: "Trả lời đúng", probInput: "1/4", children: [] },
            { id: "mq_gs", label: "Trả lời sai", probInput: "3/4", children: [] },
          ],
        },
      ],
    },
    defaultBayesOutcomeLabel: "Trả lời đúng",
  },
];

export function getDefaultPresetForGrade(grade: GradeMode): ProbPreset {
  return PROBABILITY_PRESETS.find((p) => p.grade === grade) || PROBABILITY_PRESETS[0];
}

// ============================================================
// 5. AUTOMATIC SOLUTION MARKDOWN GENERATOR (STRICT LATEX)
// ============================================================

const SUBSCRIPT_DIGIT_MAP: Record<string, string> = {
  "₀": "0",
  "₁": "1",
  "₂": "2",
  "₃": "3",
  "₄": "4",
  "₅": "5",
  "₆": "6",
  "₇": "7",
  "₈": "8",
  "₉": "9",
};

function escapeLatexPlainText(input: string): string {
  return input
    .replace(/\\/g, "")
    .replace(/([%&#_{}$])/g, "\\$1");
}

/**
 * Formats a label or arrow-separated path for use INSIDE LaTeX math mode ($...$ or $$...$$).
 * Never places \rightarrow or combining overlines inside \text{...}.
 */
function formatMathLabel(input: string): string {
  const normalized = input.replace(/\\rightarrow/g, "→");
  const segments = normalized.split(/\s*→\s*/);

  const formatSingleSegment = (seg: string): string => {
    const tokenRe = /(Ā|[A-Za-z]\u0304|[A-Za-z][₀-₉]+)/g;
    let out = "";
    let lastIdx = 0;
    let match: RegExpExecArray | null;

    while ((match = tokenRe.exec(seg)) !== null) {
      const before = seg.slice(lastIdx, match.index);
      if (before) {
        out += `\\text{${escapeLatexPlainText(before)}}`;
      }
      const tok = match[0];
      if (tok === "Ā") {
        out += "\\overline{A}";
      } else if (tok.length === 2 && tok.charCodeAt(1) === 0x0304) {
        out += `\\overline{${tok[0]}}`;
      } else {
        const base = tok[0];
        const digits = tok
          .slice(1)
          .split("")
          .map((ch) => SUBSCRIPT_DIGIT_MAP[ch] ?? ch)
          .join("");
        out += `${base}_{${digits}}`;
      }
      lastIdx = match.index + tok.length;
    }

    const tail = seg.slice(lastIdx);
    if (tail) {
      out += `\\text{${escapeLatexPlainText(tail)}}`;
    }
    return out || "\\text{?}";
  };

  return segments.map((s) => formatSingleSegment(s.trim())).join(" \\rightarrow ");
}

/**
 * Formats a node label for use OUTSIDE math mode in Vietnamese Markdown prose,
 * converting special math glyphs (Ā, B̄, A₁, →) into clean inline LaTeX ($...$).
 */
function formatMarkdownLabel(input: string): string {
  const normalized = input.replace(/\\rightarrow/g, "→");
  return normalized
    .replace(/\s*→\s*/g, " $\\rightarrow$ ")
    .replace(/Ā/g, "$\\overline{A}$")
    .replace(/([A-Za-z])\u0304/g, "$\\overline{$1}$")
    .replace(/([A-Za-z])([₀-₉]+)/g, (_, base: string, subs: string) => {
      const digits = subs
        .split("")
        .map((ch) => SUBSCRIPT_DIGIT_MAP[ch] ?? ch)
        .join("");
      return `$${base}_{${digits}}$`;
    });
}

export function generateSolutionMarkdown(params: {
  gradeMode: GradeMode;
  root: ProbNode;
  selectedLeafIds: string[];
  bayesOutcomeLabel: string;
  bayesFocusedLeafId: string | null;
  displayMode: NumberDisplayMode;
  validationIssues: Map<string, NodeValidationIssue>;
}): string {
  const {
    gradeMode,
    root,
    selectedLeafIds,
    bayesOutcomeLabel,
    bayesFocusedLeafId,
    displayMode,
    validationIssues,
  } = params;

  const paths = computeLeafPaths(root);
  if (paths.length === 0) {
    return "Chưa có nhánh kết quả nào trên sơ đồ cây.";
  }

  // ---------- GRADE 10 ----------
  if (gradeMode === "10") {
    const nOmega = paths.length;
    const selectedSet = new Set(selectedLeafIds);
    const selectedPaths = paths.filter((p) => selectedSet.has(p.leafId));
    const nA = selectedPaths.length;

    const omegaList = paths.map((p) => formatMathLabel(p.outcomeCode)).join(";\\, ");
    const aList =
      selectedPaths.length > 0
        ? selectedPaths.map((p) => formatMathLabel(p.outcomeCode)).join(";\\, ")
        : "\\varnothing";

    const probA = createFraction(BigInt(nA), BigInt(nOmega));
    const fracLatex = formatFractionLatex(probA, "fraction");
    const decLatex = formatFractionLatex(probA, "decimal");
    const rawFracLatex = `\\frac{${nA}}{${nOmega}}`;

    const lines: string[] = [
      "### Lời giải tự động — Lớp 10 (Đếm & Xác suất cổ điển)",
      "",
      `**Bước 1. Không gian mẫu $\\Omega$:**`,
      "",
      `$$\\Omega = \\left\\{ ${omegaList} \\right\\}$$`,
      "",
      `Suy ra số phần tử của không gian mẫu là: $n(\\Omega) = ${nOmega}$.`,
      "",
      `**Bước 2. Biến cố $A$ (các nút lá đã chọn):**`,
    ];

    if (nA === 0) {
      lines.push(
        `Chưa có nút lá nào được tích chọn. Hãy bấm trực tiếp vào các nút lá trên sơ đồ cây để chọn các kết quả thuận lợi cho biến cố $A$.`
      );
    } else {
      lines.push("");
      lines.push(`$$A = \\left\\{ ${aList} \\right\\}$$`);
      lines.push("");
      lines.push(`Suy ra số kết quả thuận lợi cho biến cố $A$ là: $n(A) = ${nA}$.`);
      lines.push("");
      lines.push(`**Bước 3. Xác suất của biến cố $A$:**`);
      lines.push("");
      const simplifiedStep = rawFracLatex !== fracLatex ? ` = ${fracLatex}` : "";
      const approxSign = isExactDecimalUpTo(probA, 4) ? "=" : "\\approx";
      const decSuffix = probA.den !== 1n ? ` ${approxSign} ${decLatex}` : "";
      lines.push(
        `$$P(A) = \\frac{n(A)}{n(\\Omega)} = ${rawFracLatex}${simplifiedStep}${decSuffix}$$`
      );
    }
    return lines.join("\n");
  }

  // Warn if validation issues exist for Grade 11/12
  const issueBanner =
    validationIssues.size > 0
      ? `> **Lưu ý kiểm tra dữ liệu:** Có ${validationIssues.size} vị trí xác suất chưa hợp lệ hoặc tổng nhánh khác $1$. Hãy chỉnh lại các nút báo đỏ ở bảng bên trái để kết quả chính xác tuyệt đối.\n\n`
      : "";

  // ---------- GRADE 11 ----------
  if (gradeMode === "11") {
    const selectedSet = new Set(selectedLeafIds);
    const selectedPaths = paths.filter((p) => selectedSet.has(p.leafId));

    const lines: string[] = [
      `${issueBanner}### Lời giải tự động — Lớp 11 (Quy tắc nhân & Quy tắc cộng)`,
      "",
    ];

    if (selectedPaths.length === 0) {
      lines.push(
        `Hãy bấm tích chọn **một hoặc nhiều nút lá** trên sơ đồ cây để hệ thống tự động lập biểu thức Quy tắc nhân và Quy tắc cộng xác suất.`
      );
      return lines.join("\n");
    }

    lines.push(`**Bước 1. Tính xác suất từng nhánh thuận lợi (Quy tắc nhân):**`);
    lines.push("");
    let totalProb: Fraction | null = FRAC_ZERO;
    const termLatexList: string[] = [];

    selectedPaths.forEach((p, idx) => {
      const branchDescMd = p.nodes.map((n) => formatMarkdownLabel(n.label)).join(" $\\rightarrow$ ");
      const factorLatex = p.edgeProbs.map((ep) => formatFractionLatex(ep, displayMode)).join(" \\cdot ");
      const prodLatex = formatFractionLatex(p.pathProb, displayMode);
      const exactFracStr =
        p.pathProb && displayMode === "decimal" && p.pathProb.den !== 1n
          ? ` = ${formatFractionLatex(p.pathProb, "fraction")}`
          : "";

      lines.push(
        `- **Nhánh ${idx + 1}** (${branchDescMd}): $P_{${idx + 1}} = ${factorLatex} = ${prodLatex}${exactFracStr}$`
      );

      if (p.pathProb && totalProb) {
        totalProb = addFrac(totalProb, p.pathProb);
        termLatexList.push(formatFractionLatex(p.pathProb, displayMode));
      } else {
        totalProb = null;
      }
    });

    lines.push("");
    lines.push(`**Bước 2. Tổng xác suất của biến cố $A$ (Quy tắc cộng các nhánh xung khắc):**`);
    lines.push("");
    if (totalProb) {
      const sumExpr = termLatexList.join(" + ");
      const fracResult = formatFractionLatex(totalProb, "fraction");
      const decResult = formatFractionLatex(totalProb, "decimal");
      const approxSign = isExactDecimalUpTo(totalProb, 4) ? "=" : "\\approx";
      const mainRes = displayMode === "fraction" ? fracResult : decResult;
      const altRes =
        totalProb.den === 1n
          ? ""
          : displayMode === "fraction"
            ? ` ${approxSign} ${decResult}`
            : ` = ${fracResult}`;

      if (selectedPaths.length === 1) {
        lines.push(`$$P(A) = P_1 = ${mainRes}${altRes}$$`);
      } else {
        const idxSum = selectedPaths.map((_, i) => `P_{${i + 1}}`).join(" + ");
        lines.push(`$$P(A) = ${idxSum} = ${sumExpr} = ${mainRes}${altRes}$$`);
      }
    } else {
      lines.push(`Chưa thể tính tổng vì có nhánh chứa xác suất không hợp lệ.`);
    }

    return lines.join("\n");
  }

  // ---------- GRADE 12 (TOTAL PROBABILITY & BAYES) ----------
  const targetLabel = bayesOutcomeLabel.trim();
  const matchingPaths = paths.filter((p) => p.leafLabel === targetLabel);

  const lines: string[] = [
    `${issueBanner}### Lời giải tự động — Lớp 12 (Xác suất toàn phần & Công thức Bayes)`,
    "",
  ];

  if (!targetLabel || matchingPaths.length === 0) {
    lines.push(
      `Hãy bấm chọn **một nút lá (biến cố kết quả $B$)** trên sơ đồ cây để hệ thống tự động tô sáng toàn bộ các nhánh dẫn tới $B$, tính xác suất toàn phần $P(B)$ và xác suất hậu nghiệm Bayes $P(A_k \\mid B)$.`
    );
    return lines.join("\n");
  }

  const targetMd = formatMarkdownLabel(targetLabel);
  lines.push(
    `Xét biến cố kết quả $B$: **"${targetMd}"** (gồm $${matchingPaths.length}$ nhánh dẫn tới $B$ được tô sáng trên sơ đồ).`
  );
  lines.push("");
  lines.push(`**Bước 1. Công thức Xác suất toàn phần cho $P(B)$:**`);
  lines.push("");

  let totalPB: Fraction | null = FRAC_ZERO;
  const symbolicTerms: string[] = [];
  const numericTerms: string[] = [];
  const valueTerms: string[] = [];

  matchingPaths.forEach((p, idx) => {
    const priorLabel =
      p.nodes.length >= 2
        ? p.nodes.slice(0, -1).map((n) => n.label).join(" → ")
        : p.nodes[0]?.label || `A_${idx + 1}`;
    const priorMath = formatMathLabel(priorLabel);
    const condFactors = p.edgeProbs.slice(1);
    const priorProb = p.edgeProbs[0] ?? null;

    symbolicTerms.push(`P(${priorMath}) \\cdot P(B \\mid ${priorMath})`);
    const factorExpr = [priorProb, ...condFactors]
      .map((f) => formatFractionLatex(f, displayMode))
      .join(" \\cdot ");
    numericTerms.push(factorExpr);

    if (p.pathProb && totalPB) {
      totalPB = addFrac(totalPB, p.pathProb);
      valueTerms.push(formatFractionLatex(p.pathProb, displayMode));
    } else {
      totalPB = null;
    }
  });

  if (totalPB) {
    const pbFrac = formatFractionLatex(totalPB, "fraction");
    const pbDec = formatFractionLatex(totalPB, "decimal");
    const approxSign = isExactDecimalUpTo(totalPB, 4) ? "=" : "\\approx";
    const pbMain = displayMode === "fraction" ? pbFrac : pbDec;
    const pbAlt =
      totalPB.den === 1n
        ? ""
        : displayMode === "fraction"
          ? ` ${approxSign} ${pbDec}`
          : ` = ${pbFrac}`;

    lines.push(`$$P(B) = ${symbolicTerms.join(" + ")}$$`);
    lines.push("");
    lines.push(
      `$$P(B) = ${numericTerms.join(" + ")} = ${valueTerms.join(" + ")} = ${pbMain}${pbAlt}$$`
    );

    lines.push("");
    lines.push(
      `**Bước 2. Công thức Bayes — Xác suất hậu nghiệm $P(A_k \\mid B)$** (biết biến cố $B$: "${targetMd}" đã xảy ra):`
    );

    if (totalPB.num === 0n) {
      lines.push("");
      lines.push(`Vì $P(B) = 0$ nên không xác định xác suất có điều kiện $P(A_k \\mid B)$.`);
    } else {
      matchingPaths.forEach((p, idx) => {
        const priorLabel =
          p.nodes.length >= 2
            ? p.nodes.slice(0, -1).map((n) => n.label).join(" → ")
            : p.nodes[0]?.label || `A_${idx + 1}`;
        const priorMath = formatMathLabel(priorLabel);
        const priorMd = formatMarkdownLabel(priorLabel);
        const joint = p.pathProb;
        const posterior = joint ? divFrac(joint, totalPB!) : null;
        if (!joint || !posterior) return;

        const numExpr = p.edgeProbs.map((f) => formatFractionLatex(f, displayMode)).join(" \\cdot ");
        const postFrac = formatFractionLatex(posterior, "fraction");
        const postDec = formatFractionLatex(posterior, "decimal");
        const pctFrac = mulFrac(posterior, createFraction(100n, 1n));
        const postPct = formatDecimalVN(pctFrac, 2);
        const postApprox = isExactDecimalUpTo(posterior, 4) ? "=" : "\\approx";
        const pctSign = isExactDecimalUpTo(pctFrac, 2) ? "=" : "\\approx";
        const isFocused = bayesFocusedLeafId === p.leafId;
        const focusTag = isFocused ? " **(Nhánh đang chọn)**" : "";

        const postDecPart = posterior.den !== 1n ? ` ${postApprox} ${postDec}` : "";

        lines.push("");
        lines.push(`- **Nhánh ${priorMd}**${focusTag}:`);
        lines.push("");
        lines.push(
          `$$P(${priorMath} \\mid B) = \\frac{${numExpr}}{${pbMain}} = ${postFrac}${postDecPart} \\; (${pctSign} ${postPct.replace(",", "{,}")}\\%)$$`
        );
      });
    }
  } else {
    lines.push(`Chưa thể tính $P(B)$ vì có nhánh chứa xác suất không hợp lệ.`);
  }

  return lines.join("\n");
}

// ============================================================
// 5b. STANDALONE SVG GENERATOR (COLOR & PRINT-READY B&W)
// ============================================================

function escapeXmlText(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildStandaloneTreeSvg(params: {
  layout: TreeLayoutResult;
  gradeMode: GradeMode;
  displayMode: NumberDisplayMode;
  highlightedNodeIds: Set<string>;
  highlightedEdgeIds: Set<string>;
  highlightedLeafIds: Set<string>;
  bayesFocusedLeafId: string | null;
  validationIssues: Map<string, NodeValidationIssue>;
  bwMode: boolean;
  transparentBg: boolean;
}): string {
  const {
    layout,
    gradeMode,
    displayMode,
    highlightedNodeIds,
    highlightedEdgeIds,
    highlightedLeafIds,
    bayesFocusedLeafId,
    validationIssues,
    bwMode,
    transparentBg,
  } = params;

  const fontStack = bwMode
    ? "'Times New Roman', 'DejaVu Serif', Georgia, serif"
    : "'Inter', 'Be Vietnam Pro', Arial, sans-serif";

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}" style="font-family: ${fontStack};">`
  );

  if (!bwMode) {
    parts.push(
      `<defs><filter id="ptree-shadow" x="-15%" y="-15%" width="130%" height="130%"><feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#0f172a" flood-opacity="0.08" /></filter></defs>`
    );
  }

  if (!transparentBg) {
    parts.push(`<rect x="0" y="0" width="${layout.width}" height="${layout.height}" fill="#ffffff" />`);
  }

  // Tier Header Labels
  for (let d = 0; d <= layout.maxDepth; d++) {
    const sampleNode = layout.nodes.find((n) => n.depth === d);
    if (!sampleNode) continue;
    let label = `Tầng ${d}`;
    if (d === 0) label = "Gốc";
    else if (gradeMode === "10") label = `Bước ${d}`;
    else if (gradeMode === "11") label = d === 1 ? "Lần 1 / Biến cố 1" : `Lần ${d} / Biến cố ${d}`;
    else if (gradeMode === "12") {
      if (d === 1) label = "Tiên nghiệm P(Aᵢ)";
      else if (d === layout.maxDepth) label = "Có điều kiện P(B|Aᵢ)";
      else label = `Trung gian (Tầng ${d})`;
    }

    const guideColor = bwMode ? "#94a3b8" : "#e2e8f0";
    const headerFill = bwMode
      ? "#000000"
      : gradeMode === "12" && d === 1
        ? "#4338ca"
        : gradeMode === "12" && d === layout.maxDepth
          ? "#be123c"
          : "#64748b";

    parts.push(
      `<line x1="${sampleNode.x}" y1="28" x2="${sampleNode.x}" y2="${layout.height - 16}" stroke="${guideColor}" stroke-dasharray="${bwMode ? "3 3" : "4 4"}" stroke-width="1" />`
    );
    parts.push(
      `<text x="${sampleNode.x}" y="18" text-anchor="middle" font-size="${bwMode ? 11.5 : 11}" font-weight="700" fill="${headerFill}">${escapeXmlText(label)}</text>`
    );
  }

  // Edges & Probability Pills
  for (const edge of layout.edges) {
    const isHi = highlightedEdgeIds.has(edge.id);
    const startX = edge.from.x + 42;
    const endX = edge.to.x - 42;
    const cp1x = startX + (endX - startX) * 0.45;
    const cp2x = startX + (endX - startX) * 0.55;
    const pathD = `M ${startX} ${edge.from.y} C ${cp1x} ${edge.from.y}, ${cp2x} ${edge.to.y}, ${endX} ${edge.to.y}`;

    const edgeHasErr = gradeMode !== "10" && !isValidProbFrac(edge.prob);

    const strokeColor = bwMode
      ? isHi
        ? "#000000"
        : "#475569"
      : edgeHasErr
        ? "#dc2626"
        : isHi
          ? gradeMode === "12"
            ? "#e11d48"
            : "#059669"
          : "#94a3b8";

    const strokeWidth = bwMode ? (isHi ? 3 : 1.4) : isHi ? 3 : 1.8;
    const dashAttr = bwMode && !isHi ? ` stroke-dasharray="5 3"` : "";

    parts.push(
      `<path d="${pathD}" fill="none" stroke="${strokeColor}" stroke-width="${strokeWidth}" stroke-linecap="round"${dashAttr} />`
    );

    if (gradeMode !== "10") {
      const probText = isValidProbFrac(edge.prob)
        ? formatFractionPlain(edge.prob, displayMode)
        : edge.rawProb || "!";
      const pillWidth = Math.max(36, probText.length * 7.8 + 14);

      const pillFill = bwMode
        ? "#ffffff"
        : edgeHasErr
          ? "#fef2f2"
          : isHi
            ? gradeMode === "12"
              ? "#fff1f2"
              : "#ecfdf5"
            : "#ffffff";
      const pillStroke = bwMode
        ? isHi
          ? "#000000"
          : "#475569"
        : edgeHasErr
          ? "#ef4444"
          : isHi
            ? strokeColor
            : "#cbd5e1";
      const pillStrokeW = bwMode ? (isHi ? 1.6 : 1) : isHi ? 1.5 : 1;
      const pillTextFill = bwMode
        ? "#000000"
        : edgeHasErr
          ? "#b91c1c"
          : isHi
            ? strokeColor
            : "#334155";

      parts.push(
        `<rect x="${edge.labelX - pillWidth / 2}" y="${edge.labelY - 11}" width="${pillWidth}" height="22" rx="11" fill="${pillFill}" stroke="${pillStroke}" stroke-width="${pillStrokeW}" />`
      );
      parts.push(
        `<text x="${edge.labelX}" y="${edge.labelY + 4}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${pillTextFill}">${escapeXmlText(probText)}</text>`
      );
    }
  }

  // Nodes & Leaf Summaries
  for (const ln of layout.nodes) {
    const isHi = highlightedNodeIds.has(ln.id);
    const isSelectedLeaf = highlightedLeafIds.has(ln.id);
    const isFocusedBayes = gradeMode === "12" && bayesFocusedLeafId === ln.id;
    const nodeHasIssue = validationIssues.has(ln.id);

    const labelDisplay =
      ln.node.label.length > 16 ? `${ln.node.label.slice(0, 15)}…` : ln.node.label;
    const boxWidth = Math.max(84, Math.min(138, labelDisplay.length * 7.4 + 24));
    const boxHeight = 32;

    let fillColor = "#ffffff";
    let strokeColor = bwMode ? "#334155" : "#cbd5e1";
    let textColor = bwMode ? "#000000" : "#1e293b";

    if (bwMode) {
      if (ln.depth === 0) {
        fillColor = "#f1f5f9";
        strokeColor = "#000000";
        textColor = "#000000";
      } else if (isSelectedLeaf) {
        fillColor = "#e2e8f0";
        strokeColor = "#000000";
        textColor = "#000000";
      } else if (isHi) {
        fillColor = "#f8fafc";
        strokeColor = "#000000";
        textColor = "#000000";
      }
    } else if (nodeHasIssue) {
      fillColor = "#fef2f2";
      strokeColor = "#dc2626";
      textColor = "#991b1b";
    } else if (ln.depth === 0) {
      fillColor = "#eef2ff";
      strokeColor = "#4f46e5";
      textColor = "#312e81";
    } else if (isSelectedLeaf) {
      fillColor = gradeMode === "12" ? "#ffe4e6" : "#d1fae5";
      strokeColor = gradeMode === "12" ? "#e11d48" : "#059669";
      textColor = gradeMode === "12" ? "#881337" : "#065f46";
    } else if (isHi) {
      fillColor = gradeMode === "12" ? "#fff1f2" : "#ecfdf5";
      strokeColor = gradeMode === "12" ? "#fb7185" : "#34d399";
      textColor = "#0f172a";
    }

    const strokeWidth = isFocusedBayes
      ? 3
      : isSelectedLeaf || ln.depth === 0
        ? bwMode
          ? 2.4
          : 2.2
        : bwMode && isHi
          ? 2
          : 1.4;
    const filterAttr = bwMode ? "" : ` filter="url(#ptree-shadow)"`;

    parts.push(
      `<rect x="${ln.x - boxWidth / 2}" y="${ln.y - boxHeight / 2}" width="${boxWidth}" height="${boxHeight}" rx="9" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}"${filterAttr} />`
    );
    parts.push(
      `<text x="${ln.x}" y="${ln.y + 4}" text-anchor="middle" font-size="12" font-weight="${ln.depth === 0 || isSelectedLeaf || (bwMode && isHi) ? 700 : 600}" fill="${textColor}">${escapeXmlText(labelDisplay)}</text>`
    );

    if (ln.isLeaf) {
      const leafRightText =
        gradeMode === "10"
          ? `(${ln.outcomeCode})`
          : `P = ${formatFractionPlain(ln.pathProb, displayMode)}`;
      const rightW = Math.max(66, leafRightText.length * 7.4 + 16);
      const rightFill = bwMode
        ? isSelectedLeaf
          ? "#000000"
          : "#ffffff"
        : isSelectedLeaf
          ? gradeMode === "12"
            ? "#e11d48"
            : "#059669"
          : "#f8fafc";
      const rightStroke = bwMode
        ? isSelectedLeaf
          ? "#000000"
          : "#475569"
        : isSelectedLeaf
          ? gradeMode === "12"
            ? "#be123c"
            : "#047857"
          : "#e2e8f0";
      const rightTextFill = bwMode
        ? isSelectedLeaf
          ? "#ffffff"
          : "#000000"
        : isSelectedLeaf
          ? "#ffffff"
          : "#334155";

      parts.push(
        `<rect x="${ln.x + boxWidth / 2 + 10}" y="${ln.y - 12}" width="${rightW}" height="24" rx="6" fill="${rightFill}" stroke="${rightStroke}" stroke-width="${bwMode ? 1.2 : 1}" />`
      );
      parts.push(
        `<text x="${ln.x + boxWidth / 2 + 18}" y="${ln.y + 4}" text-anchor="start" font-size="11.5" font-weight="700" fill="${rightTextFill}">${escapeXmlText(leafRightText)}</text>`
      );
    }
  }

  parts.push(`</svg>`);
  return parts.join("");
}

// ============================================================
// 6. STANDARD LATEX / TIKZ EXPORT GENERATOR
// ============================================================

function formatTikzLabel(input: string): string {
  const escaped = escapeLatexPlainText(input.replace(/\\rightarrow/g, "→"));
  return escaped
    .replace(/\s*→\s*/g, " $\\rightarrow$ ")
    .replace(/Ā/g, "$\\overline{A}$")
    .replace(/([A-Za-z])\u0304/g, "$\\overline{$1}$")
    .replace(/([A-Za-z])([₀-₉]+)/g, (_, base: string, subs: string) => {
      const digits = subs
        .split("")
        .map((ch) => SUBSCRIPT_DIGIT_MAP[ch] ?? ch)
        .join("");
      return `$${base}_{${digits}}$`;
    });
}

export function generateTikzCode(params: {
  root: ProbNode;
  gradeMode: GradeMode;
  displayMode: NumberDisplayMode;
  highlightedNodeIds: Set<string>;
}): string {
  const { root, gradeMode, displayMode, highlightedNodeIds } = params;
  const depth = Math.max(1, getTreeDepth(root));

  const levelStyles: string[] = [];
  for (let d = 1; d <= depth; d++) {
    const siblingDist = d === 1 ? "3.2cm" : d === 2 ? "1.6cm" : d === 3 ? "0.95cm" : "0.65cm";
    levelStyles.push(`  level ${d}/.style={sibling distance=${siblingDist}, level distance=3.0cm}`);
  }

  const formatNodeRecursive = (
    node: ProbNode,
    indent: number,
    isRoot: boolean,
    siblingIdx: number,
    siblingCount: number
  ): string => {
    const pad = " ".repeat(indent);
    const safeLbl = formatTikzLabel(node.label);
    const isHi = highlightedNodeIds.has(node.id);
    const nodeStyle = isRoot
      ? "[rootnode]"
      : isHi
        ? "[leafhi]"
        : node.children.length === 0
          ? "[leafnode]"
          : "[innernode]";

    let line = isRoot ? `${pad}\\node${nodeStyle} {${safeLbl}}` : `${pad}child { node${nodeStyle} {${safeLbl}}`;

    if (node.children.length > 0) {
      const childLines = node.children.map((ch, idx) =>
        formatNodeRecursive(ch, indent + 2, false, idx, node.children.length)
      );
      line += "\n" + childLines.join("\n");
    }

    if (!isRoot) {
      if (gradeMode !== "10") {
        const parsed = parseProbabilityInput(node.probInput);
        const probLatex = parsed ? formatFractionLatex(parsed, displayMode) : escapeLatexPlainText(node.probInput);
        const pos = siblingIdx < siblingCount / 2 ? "above" : "below";
        const edgeStyle = isHi ? "[draw=red!75!black, thick]" : "";
        line += `\n${pad}  edge from parent${edgeStyle} node[${pos}, sloped, font=\\footnotesize] {$${probLatex}$}`;
      } else if (isHi) {
        line += `\n${pad}  edge from parent[draw=emerald!70!black, thick]`;
      }
      line += `\n${pad}}`;
    } else {
      line += ";";
    }
    return line;
  };

  return [
    "% Yêu cầu gói: \\usepackage{tikz}",
    "\\begin{tikzpicture}[",
    "  grow=right,",
    "  >=stealth,",
    "  edge from parent/.style={draw=gray!70, thick, -latex},",
    "  rootnode/.style={draw=blue!70!black, fill=blue!8, rounded corners=4pt, font=\\bfseries\\small, inner sep=4pt},",
    "  innernode/.style={draw=slate!70, fill=white, rounded corners=4pt, font=\\small, inner sep=4pt},",
    "  leafnode/.style={draw=teal!70!black, fill=teal!6, rounded corners=4pt, font=\\small, inner sep=4pt},",
    "  leafhi/.style={draw=red!75!black, fill=red!10, rounded corners=4pt, font=\\bfseries\\small, inner sep=4pt},",
    ...levelStyles.map((s, i) => (i < levelStyles.length - 1 ? `${s},` : s)),
    "]",
    formatNodeRecursive(root, 2, true, 0, 1),
    "\\end{tikzpicture}",
  ].join("\n");
}

// ============================================================
// 7. SANITIZE AI-EXTRACTED TREE JSON
// ============================================================

export function sanitizeAiTreePayload(raw: any): {
  grade: GradeMode;
  root: ProbNode;
  selectedOutcomeLabel?: string;
  selectedLeafLabels?: string[];
  summary?: string;
} | null {
  if (!raw || typeof raw !== "object") return null;

  const gradeRaw = String(raw.grade || raw.gradeMode || "12").trim();
  const grade: GradeMode =
    gradeRaw.includes("10") ? "10" : gradeRaw.includes("11") ? "11" : "12";

  const rootRaw = raw.tree || raw.root || raw;
  if (!rootRaw || typeof rootRaw !== "object") return null;

  const convertNode = (n: any, depth: number): ProbNode => {
    const label = String(n?.label || n?.name || (depth === 0 ? "Bắt đầu" : "Nhánh")).trim().slice(0, 40);
    let probInput = "";
    if (depth > 0) {
      const rawProb = n?.prob ?? n?.probability ?? n?.probInput ?? n?.p ?? "";
      probInput = String(rawProb).trim();
    }
    const rawChildren = Array.isArray(n?.children) ? n.children : [];
    const limitedChildren = depth >= 4 ? [] : rawChildren.slice(0, 6);
    return {
      id: genNodeId("ai"),
      label,
      probInput,
      children: limitedChildren.map((ch: any) => convertNode(ch, depth + 1)),
    };
  };

  const root = convertNode(rootRaw, 0);
  if (root.children.length === 0) return null;

  return {
    grade,
    root,
    selectedOutcomeLabel:
      typeof raw.targetOutcome === "string"
        ? raw.targetOutcome.trim()
        : typeof raw.bayesTarget === "string"
          ? raw.bayesTarget.trim()
          : undefined,
    selectedLeafLabels: Array.isArray(raw.selectedLeaves)
      ? raw.selectedLeaves.map((x: any) => String(x).trim()).filter(Boolean)
      : undefined,
    summary: typeof raw.summary === "string" ? raw.summary.trim() : undefined,
  };
}
