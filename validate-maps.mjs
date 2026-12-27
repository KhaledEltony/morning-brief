import fs from "node:fs";
import path from "node:path";

const DEFAULT_PROJECTS_PATH = path.resolve("projects.json");
const DEFAULT_MAP_PATH = path.resolve("projects-map.json");

function loadJson(filePath) {
  const raw = fs.readFileSync(filePath, "utf8");
  return JSON.parse(raw);
}

function indexPortalProjects(projectsData) {
  const map = new Map();

  if (Array.isArray(projectsData)) {
    for (const item of projectsData) {
      const key = item?.id ?? item?.key ?? item?.code ?? item?.project_ref;
      if (key) map.set(String(key), item);
    }
    return map;
  }

  if (projectsData && typeof projectsData === "object") {
    const source =
      projectsData.projects && typeof projectsData.projects === "object"
        ? projectsData.projects
        : projectsData;

    if (Array.isArray(source)) {
      for (const item of source) {
        const key = item?.id ?? item?.key ?? item?.code ?? item?.project_ref;
        if (key) map.set(String(key), item);
      }
    } else {
      for (const [key, item] of Object.entries(source)) {
        if (key === "$schema" || key === "meta") continue;
        map.set(String(key), item);
      }
    }
  }

  return map;
}

function validateMaps(projectsPath = DEFAULT_PROJECTS_PATH, mapPath = DEFAULT_MAP_PATH) {
  const projectsData = loadJson(projectsPath);
  const mapData = loadJson(mapPath);

  const portalProjects = indexPortalProjects(projectsData);
  const branches = Array.isArray(mapData.branches) ? mapData.branches : [];
  const nodes = Array.isArray(mapData.nodes) ? mapData.nodes : [];
  const edges = Array.isArray(mapData.edges) ? mapData.edges : [];

  const branchIds = new Set(branches.map((b) => b?.id).filter(Boolean));
  const nodeByCode = new Map();
  const seenProjectRefs = new Set();

  const errors = {
    duplicateCodes: [],
    duplicateNumbers: [],
    counterConflicts: [],
    invalidBranches: [],
    missingProjectRefs: [],
    duplicateProjectRefs: [],
    brokenEdges: [],
    invalidRelationTypes: [],
    selfEdges: [],
  };

  const warnings = {
    unlinkedPortalProjects: [],
    isolatedNodes: [],
    missingValues: [],
  };

  const nextNumber = mapData?.meta?.numbering?.next_number;
  let maxNodeNumber = 0;

  // 1) فحص العقد والترقيم الثابت والربط بـ projects.json
  for (const node of nodes) {
    const code = node?.code;
    const num = node?.number;
    const ref = node?.project_ref;

    if (!code) {
      errors.duplicateCodes.push({ code: "(فارغ)", node });
    } else if (nodeByCode.has(code)) {
      errors.duplicateCodes.push({ code, first: nodeByCode.get(code), duplicate: node });
    } else {
      nodeByCode.set(code, node);
    }

    if (typeof num === "number" && Number.isFinite(num)) {
      if (num > maxNodeNumber) maxNodeNumber = num;
    } else {
      errors.duplicateNumbers.push({ code, number: num, reason: "رقم غير صالح أو مفقود" });
    }

    if (!node?.branch_id || !branchIds.has(node.branch_id)) {
      errors.invalidBranches.push({ code, branch_id: node?.branch_id ?? "(فارغ)" });
    }

    if (!ref || !portalProjects.has(String(ref))) {
      errors.missingProjectRefs.push({ code, project_ref: ref ?? "(فارغ)" });
    } else {
      if (seenProjectRefs.has(String(ref))) {
        errors.duplicateProjectRefs.push({ code, project_ref: String(ref) });
      }
      seenProjectRefs.add(String(ref));
    }

    // رصد الحقول الفارغة أو غير المسجلة
    const promptText = node?.original_prompt?.text;
    const dataSource = node?.details?.data_source;
    if (!promptText || String(promptText).trim() === "" || promptText === "مش مسجّل") {
      warnings.missingValues.push({ code, field: "original_prompt.text" });
    }
    if (!dataSource || String(dataSource).trim() === "" || dataSource === "مش مسجّل") {
      warnings.missingValues.push({ code, field: "details.data_source" });
    }
  }

  // التحقق من أرقام مكررة مستقلة عن الكود (لو اختلف التنسيق)
  const numberBuckets = new Map();
  for (const node of nodes) {
    if (typeof node?.number !== "number") continue;
    const list = numberBuckets.get(node.number) ?? [];
    list.push(node.code);
    numberBuckets.set(node.number, list);
  }
  for (const [num, codes] of numberBuckets.entries()) {
    if (codes.length > 1) {
      errors.duplicateNumbers.push({ number: num, codes });
    }
  }

  // فحص عدّاد الترقيم الثابت
  if (typeof nextNumber === "number" && nextNumber <= maxNodeNumber) {
    errors.counterConflicts.push({
      next_number: nextNumber,
      max_existing_number: maxNodeNumber,
      message: "next_number يجب أن يكون أكبر من أعلى رقم عقدة مسجل",
    });
  }

  // 2) فحص الروابط المؤكدة والمحتملة
  const connectedCodes = new Set();
  const allowedRelations = new Set(["confirmed", "probable"]);

  for (const edge of edges) {
    const id = edge?.id ?? "(بدون id)";
    const from = edge?.from_code;
    const to = edge?.to_code;
    const rel = edge?.relation_type;

    const fromExists = from && nodeByCode.has(from);
    const toExists = to && nodeByCode.has(to);

    if (!fromExists || !toExists) {
      errors.brokenEdges.push({
        edge_id: id,
        from_code: from ?? "(فارغ)",
        to_code: to ?? "(فارغ)",
        missing: [
          !fromExists ? `from_code:${from ?? "null"}` : null,
          !toExists ? `to_code:${to ?? "null"}` : null,
        ].filter(Boolean),
      });
    }

    if (from && to && from === to) {
      errors.selfEdges.push({ edge_id: id, code: from });
    }

    if (!allowedRelations.has(rel)) {
      errors.invalidRelationTypes.push({ edge_id: id, relation_type: rel ?? "(فارغ)" });
    }

    if (fromExists) connectedCodes.add(from);
    if (toExists) connectedCodes.add(to);
  }

  // 3) تحذيرات العقد المعزولة ومشاريع البورتال غير المربوطة
  for (const node of nodes) {
    if (node?.code && !connectedCodes.has(node.code)) {
      warnings.isolatedNodes.push(node.code);
    }
  }

  for (const portalKey of portalProjects.keys()) {
    if (!seenProjectRefs.has(portalKey)) {
      warnings.unlinkedPortalProjects.push(portalKey);
    }
  }

  // طباعة التقرير
  const criticalCount =
    errors.duplicateCodes.length +
    errors.duplicateNumbers.length +
    errors.counterConflicts.length +
    errors.invalidBranches.length +
    errors.missingProjectRefs.length +
    errors.duplicateProjectRefs.length +
    errors.brokenEdges.length +
    errors.invalidRelationTypes.length +
    errors.selfEdges.length;

  console.log("=== تقرير التحقق من خريطة المشاريع ===");
  console.log(`الفروع: ${branches.length} | العقد: ${nodes.length} | الروابط: ${edges.length}`);
  console.log(`مشاريع البورتال المفهرسة: ${portalProjects.size}`);
  console.log(`أخطاء حرجة: ${criticalCount}`);

  if (errors.duplicateCodes.length) console.log("\n[خطأ] أكواد مكررة:", errors.duplicateCodes);
  if (errors.duplicateNumbers.length) console.log("\n[خطأ] أرقام مكررة/غير صالحة:", errors.duplicateNumbers);
  if (errors.counterConflicts.length) console.log("\n[خطأ] تعارض عدّاد الترقيم:", errors.counterConflicts);
  if (errors.invalidBranches.length) console.log("\n[خطأ] فروع غير موجودة:", errors.invalidBranches);
  if (errors.missingProjectRefs.length) console.log("\n[خطأ] مراجع مفقودة في projects.json:", errors.missingProjectRefs);
  if (errors.duplicateProjectRefs.length) console.log("\n[خطأ] مراجع مكررة لـ projects.json:", errors.duplicateProjectRefs);
  if (errors.brokenEdges.length) console.log("\n[خطأ] روابط مكسورة:", errors.brokenEdges);
  if (errors.invalidRelationTypes.length) console.log("\n[خطأ] نوع رابط غير مسموح:", errors.invalidRelationTypes);
  if (errors.selfEdges.length) console.log("\n[خطأ] روابط ذاتية:", errors.selfEdges);

  if (warnings.unlinkedPortalProjects.length) {
    console.log("\n[تحذير] مشاريع في projects.json بلا عقدة:", warnings.unlinkedPortalProjects);
  }
  if (warnings.isolatedNodes.length) {
    console.log("\n[تحذير] عقد معزولة بلا روابط:", warnings.isolatedNodes);
  }
  if (warnings.missingValues.length) {
    console.log("\n[تحذير] حقول غير مسجلة/فارغة:", warnings.missingValues);
  }

  return criticalCount === 0;
}

const [, , pArg, mArg] = process.argv;
const ok = validateMaps(
  pArg ? path.resolve(pArg) : DEFAULT_PROJECTS_PATH,
  mArg ? path.resolve(mArg) : DEFAULT_MAP_PATH
);
process.exit(ok ? 0 : 1);