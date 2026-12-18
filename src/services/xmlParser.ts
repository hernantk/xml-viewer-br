import type { ParsedDocument, DocumentType } from "@/types/common";
import type { Nfe, InfNFe, Ide, Emit, Dest, Det, Prod, Rastro, Med, Imposto, IcmsGroup, IpiGroup, PisGroup, CofinsGroup, Total, ICMSTot, Transp, Transporta, VeicTransp, Vol, Cobr, Fatura, Duplicata, Pag, InfAdic, ProtNFe, IbsCbsItem, IsItem, IbsCbsTot, IsTot } from "@/types/nfe";
import type { Cte, InfCte, IdeCte, EmitCte, PartyCte, VPrest, ImpCte, IcmsCte, InfCTeNorm, InfCarga, InfDoc, InfModal, ComplCte, ProtCTe } from "@/types/cte";
import type { CompNfse, InfNfse, ValoresNfse, PrestadorServico, TomadorServico, EnderecoNfse, Contato, OrgaoGerador, DeclaracaoPrestacaoServico, Servico, ValoresServico, SpedCompNfse, SpedIbsCbsDps, SpedIbsCbsNfse } from "@/types/nfse";

function getEl(parent: Element, tagName: string): Element | null {
  return parent.getElementsByTagName(tagName)[0] || null;
}

function requireEl(parent: Element, tagName: string, context: string): Element {
  const el = getEl(parent, tagName);
  if (!el) {
    throw new Error(`Elemento ${tagName} não encontrado em ${context}.`);
  }
  return el;
}

function getTxt(parent: Element, tagName: string): string {
  const el = getEl(parent, tagName);
  return el?.textContent?.trim() ?? "";
}

function getElAll(parent: Element, tagName: string): Element[] {
  return Array.from(parent.getElementsByTagName(tagName));
}

export function detectDocumentType(xml: string): DocumentType {
  const normalizedXml = xml.replace(/^\uFEFF/, "").trim();
  if (normalizedXml.length === 0) {
    throw new Error("Arquivo XML vazio.");
  }

  try {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(normalizedXml, "text/xml");
    const parseError = xmlDoc.getElementsByTagName("parsererror");
    if (parseError.length === 0) {
      const root = xmlDoc.documentElement;
      const rootName = root.localName.toLowerCase();
      const namespace = root.namespaceURI?.toLowerCase() ?? "";

      if (namespace.includes("sped.fazenda.gov.br/nfse") || getEl(root, "infNFSe")) {
        return "nfse-sped";
      }
      if (rootName.includes("cte") || namespace.includes("portalfiscal.inf.br/cte") || getEl(root, "infCte")) {
        return "cte";
      }
      if (rootName.includes("nfe") || namespace.includes("portalfiscal.inf.br/nfe") || getEl(root, "infNFe")) {
        return "nfe";
      }
      if (rootName.includes("nfse") || namespace.includes("abrasf") || getEl(root, "InfNfse") || getEl(root, "InfNFSe")) {
        return "nfse";
      }
    }
  } catch {
    // Fall back to textual detection; parseXml will report invalid XML later.
  }

  const lowerXml = normalizedXml.toLowerCase();

  if (lowerXml.includes("sped.fazenda.gov.br/nfse")) {
    return "nfse-sped";
  }
  // CT-e must be checked before NF-e because CT-e XMLs can contain <infNFe> references
  if (lowerXml.includes("cteproc") || lowerXml.includes("<cte") || lowerXml.includes("infcte") || lowerXml.includes("portalfiscal.inf.br/cte")) {
    return "cte";
  }
  if (lowerXml.includes("nfeproc") || lowerXml.includes("<nfe") || lowerXml.includes("infnfe") || lowerXml.includes("portalfiscal.inf.br/nfe")) {
    return "nfe";
  }
  if (lowerXml.includes("compnfse") || lowerXml.includes("abrasf")) {
    return "nfse";
  }
  if (lowerXml.includes("infnfse") || lowerXml.includes("<nfse")) {
    return "nfse";
  }
  return "xml";
}

export function parseXml(xmlString: string): ParsedDocument {
  const docType = detectDocumentType(xmlString);
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, "text/xml");

  const parseError = xmlDoc.getElementsByTagName("parsererror");
  if (parseError.length > 0) {
    throw new Error("XML inválido: " + (parseError[0].textContent || "erro de análise"));
  }

  switch (docType) {
    case "nfe":
      return { documentType: "nfe", nfe: parseNfe(xmlDoc) };
    case "cte":
      return { documentType: "cte", cte: parseCte(xmlDoc) };
    case "nfse":
      return { documentType: "nfse", nfse: parseNfse(xmlDoc) };
    case "nfse-sped":
      return { documentType: "nfse-sped", spedNfse: parseSpedNfse(xmlDoc) };
    default:
      return { documentType: "xml" };
  }
}

// ============================================================
// NF-e Parser
// ============================================================

function parseNfe(doc: Document): Nfe {
  const infNFeEl = getEl(doc.documentElement, "infNFe");
  if (!infNFeEl) throw new Error("Documento detectado como NF-e, mas o elemento infNFe não foi encontrado.");

  const protNFeEl = getEl(doc.documentElement, "protNFe");

  return {
    infNFe: parseInfNFe(infNFeEl),
    protNFe: protNFeEl ? parseProtNFe(protNFeEl) : undefined,
  };
}

function parseInfNFe(el: Element): InfNFe {
  const ideEl = requireEl(el, "ide", "infNFe");
  const emitEl = requireEl(el, "emit", "infNFe");
  const destEl = getEl(el, "dest");
  const totalEl = requireEl(el, "total", "infNFe");
  const transpEl = requireEl(el, "transp", "infNFe");
  const cobrEl = getEl(el, "cobr");
  const pagEl = getEl(el, "pag");
  const infAdicEl = getEl(el, "infAdic");

  const detEls = getElAll(el, "det").filter(
    (d) => d.parentElement === el
  );

  return {
    id: el.getAttribute("Id") || "",
    versao: el.getAttribute("versao") || "",
    ide: parseIde(ideEl),
    emit: parseEmit(emitEl),
    dest: destEl ? parseDest(destEl) : undefined,
    det: detEls.map(parseDet),
    total: parseTotal(totalEl),
    transp: parseTransp(transpEl),
    cobr: cobrEl ? parseCobr(cobrEl) : undefined,
    pag: pagEl ? parsePag(pagEl) : undefined,
    infAdic: infAdicEl ? parseInfAdic(infAdicEl) : undefined,
  };
}

function parseIde(el: Element): Ide {
  return {
    cUF: getTxt(el, "cUF"),
    cNF: getTxt(el, "cNF"),
    natOp: getTxt(el, "natOp"),
    mod: getTxt(el, "mod"),
    serie: getTxt(el, "serie"),
    nNF: getTxt(el, "nNF"),
    dhEmi: getTxt(el, "dhEmi"),
    dhSaiEnt: getTxt(el, "dhSaiEnt") || undefined,
    tpNF: getTxt(el, "tpNF"),
    idDest: getTxt(el, "idDest"),
    cMunFG: getTxt(el, "cMunFG"),
    tpImp: getTxt(el, "tpImp"),
    tpEmis: getTxt(el, "tpEmis"),
    cDV: getTxt(el, "cDV"),
    tpAmb: getTxt(el, "tpAmb"),
    finNFe: getTxt(el, "finNFe"),
    indFinal: getTxt(el, "indFinal"),
    indPres: getTxt(el, "indPres"),
    procEmi: getTxt(el, "procEmi"),
    verProc: getTxt(el, "verProc"),
  };
}

function parseEndereco(el: Element) {
  return {
    xLgr: getTxt(el, "xLgr"),
    nro: getTxt(el, "nro"),
    xCpl: getTxt(el, "xCpl") || undefined,
    xBairro: getTxt(el, "xBairro"),
    cMun: getTxt(el, "cMun"),
    xMun: getTxt(el, "xMun"),
    UF: getTxt(el, "UF"),
    CEP: getTxt(el, "CEP"),
    cPais: getTxt(el, "cPais") || undefined,
    xPais: getTxt(el, "xPais") || undefined,
    fone: getTxt(el, "fone") || undefined,
  };
}

function parseEmit(el: Element): Emit {
  const enderEl = requireEl(el, "enderEmit", "emit");
  return {
    CNPJ: getTxt(el, "CNPJ") || undefined,
    CPF: getTxt(el, "CPF") || undefined,
    xNome: getTxt(el, "xNome"),
    xFant: getTxt(el, "xFant") || undefined,
    enderEmit: parseEndereco(enderEl),
    IE: getTxt(el, "IE"),
    IM: getTxt(el, "IM") || undefined,
    CRT: getTxt(el, "CRT"),
    CNAE: getTxt(el, "CNAE") || undefined,
  };
}

function parseDest(el: Element): Dest {
  const enderEl = getEl(el, "enderDest");
  return {
    CNPJ: getTxt(el, "CNPJ") || undefined,
    CPF: getTxt(el, "CPF") || undefined,
    xNome: getTxt(el, "xNome"),
    enderDest: enderEl ? parseEndereco(enderEl) : undefined,
    indIEDest: getTxt(el, "indIEDest"),
    IE: getTxt(el, "IE") || undefined,
    email: getTxt(el, "email") || undefined,
  };
}

function parseDet(el: Element): Det {
  const item = el.getAttribute("nItem") || "item da NF-e";
  const prodEl = requireEl(el, "prod", `det ${item}`);
  const impostoEl = requireEl(el, "imposto", `det ${item}`);
  return {
    nItem: el.getAttribute("nItem") || "",
    prod: parseProd(prodEl),
    imposto: parseImposto(impostoEl),
    infAdProd: getDirectTxt(el, "infAdProd") || undefined,
    vItem: getDirectTxt(el, "vItem") || undefined,
  };
}

function parseProd(el: Element): Prod {
  return {
    cProd: getTxt(el, "cProd"),
    cEAN: getTxt(el, "cEAN"),
    xProd: getTxt(el, "xProd"),
    NCM: getTxt(el, "NCM"),
    CFOP: getTxt(el, "CFOP"),
    uCom: getTxt(el, "uCom"),
    qCom: getTxt(el, "qCom"),
    vUnCom: getTxt(el, "vUnCom"),
    vProd: getTxt(el, "vProd"),
    cEANTrib: getTxt(el, "cEANTrib"),
    uTrib: getTxt(el, "uTrib"),
    qTrib: getTxt(el, "qTrib"),
    vUnTrib: getTxt(el, "vUnTrib"),
    indTot: getTxt(el, "indTot"),
    vFrete: getTxt(el, "vFrete") || undefined,
    vSeg: getTxt(el, "vSeg") || undefined,
    vDesc: getTxt(el, "vDesc") || undefined,
    vOutro: getTxt(el, "vOutro") || undefined,
    rastro: parseRastro(el),
    med: parseMed(el),
  };
}

function parseRastro(el: Element): Rastro[] | undefined {
  const rastroEls = Array.from(el.children).filter((c) => c.tagName === "rastro");
  if (rastroEls.length === 0) return undefined;
  return rastroEls.map((r) => ({
    nLote: getTxt(r, "nLote"),
    qLote: getTxt(r, "qLote") || undefined,
    dFab: getTxt(r, "dFab") || undefined,
    dVal: getTxt(r, "dVal") || undefined,
    cAgreg: getTxt(r, "cAgreg") || undefined,
  }));
}

function parseMed(el: Element): Med | undefined {
  const medEl = getEl(el, "med");
  if (!medEl) return undefined;
  return {
    cProdANVISA: getTxt(medEl, "cProdANVISA") || undefined,
    xMotivoIsencao: getTxt(medEl, "xMotivoIsencao") || undefined,
    vPMC: getTxt(medEl, "vPMC") || undefined,
  };
}

function parseImposto(el: Element): Imposto {
  // NB: getEl usa getElementsByTagName (recursivo). Para grupos de imposto
  // precisamos do filho direto, senão um <vBC> do IBS seria confundido etc.
  // Como os grupos são filhos diretos de <imposto>, filtramos por parent.
  const directChild = (tag: string): Element | null => {
    for (let i = 0; i < el.children.length; i++) {
      if (el.children[i].tagName === tag) return el.children[i] as Element;
    }
    return getEl(el, tag);
  };
  const icmsEl = directChild("ICMS");
  const ipiEl = directChild("IPI");
  const pisEl = directChild("PIS");
  const cofinsEl = directChild("COFINS");
  const ibsCbsEl = directChild("IBSCBS");
  const isEl = directChild("IS");

  return {
    vTotTrib: getTxt(el, "vTotTrib") || undefined,
    ICMS: icmsEl ? parseIcms(icmsEl) : undefined,
    IPI: ipiEl ? parseIpi(ipiEl) : undefined,
    PIS: pisEl ? parsePis(pisEl) : undefined,
    COFINS: cofinsEl ? parseCofins(cofinsEl) : undefined,
    IBSCBS: ibsCbsEl ? parseIbsCbs(ibsCbsEl) : undefined,
    IS: isEl ? parseIsItem(isEl) : undefined,
  };
}

function parseIcms(el: Element): IcmsGroup {
  // ICMS has many variants (ICMS00, ICMS10, ..., ICMSSN101, etc.)
  // Get the first child element which is the actual variant
  const variant = el.children[0];
  if (!variant) return { orig: "", CST: "" };

  return {
    orig: getTxt(variant, "orig"),
    CST: getTxt(variant, "CST") || undefined,
    CSOSN: getTxt(variant, "CSOSN") || undefined,
    vBC: getTxt(variant, "vBC") || undefined,
    pICMS: getTxt(variant, "pICMS") || undefined,
    vICMS: getTxt(variant, "vICMS") || undefined,
    vBCST: getTxt(variant, "vBCST") || undefined,
    pICMSST: getTxt(variant, "pICMSST") || undefined,
    vICMSST: getTxt(variant, "vICMSST") || undefined,
    vICMSDeson: getTxt(variant, "vICMSDeson") || undefined,
    motDesICMS: getTxt(variant, "motDesICMS") || undefined,
    pRedBC: getTxt(variant, "pRedBC") || undefined,
  };
}

function firstChildByTag(parent: Element, tag: string): Element | null {
  for (let i = 0; i < parent.children.length; i++) {
    if (parent.children[i].tagName === tag) return parent.children[i] as Element;
  }
  return null;
}

function getDirectTxt(parent: Element, tag: string): string {
  const child = firstChildByTag(parent, tag);
  return child?.textContent?.trim() ?? "";
}

function parseIbsCbs(el: Element): IbsCbsItem {
  const result: IbsCbsItem = {
    CST: getDirectTxt(el, "CST") || getTxt(el, "CST") || undefined,
    cClassTrib: getDirectTxt(el, "cClassTrib") || getTxt(el, "cClassTrib") || undefined,
    indDoacao: getDirectTxt(el, "indDoacao") || undefined,
  };

  const gIBSCBS = firstChildByTag(el, "gIBSCBS");
  if (gIBSCBS) {
    result.vBC = getDirectTxt(gIBSCBS, "vBC") || getTxt(gIBSCBS, "vBC") || undefined;

    const gIBSUF = firstChildByTag(gIBSCBS, "gIBSUF") || getEl(gIBSCBS, "gIBSUF");
    if (gIBSUF) {
      const gRedUF = firstChildByTag(gIBSUF, "gRed") || getEl(gIBSUF, "gRed");
      const gDifUF = firstChildByTag(gIBSUF, "gDif") || getEl(gIBSUF, "gDif");
      const gDevTribUF = firstChildByTag(gIBSUF, "gDevTrib") || getEl(gIBSUF, "gDevTrib");
      result.pIBSUF = getDirectTxt(gIBSUF, "pIBSUF") || undefined;
      result.pIBSUFEfet = (gRedUF ? getDirectTxt(gRedUF, "pAliqEfet") : "") || getTxt(gIBSUF, "pAliqEfet") || undefined;
      result.pRedAliqUF = (gRedUF ? getDirectTxt(gRedUF, "pRedAliq") : "") || undefined;
      result.vDifUF = (gDifUF ? getDirectTxt(gDifUF, "vDif") : "") || undefined;
      result.vDevTribUF = (gDevTribUF ? getDirectTxt(gDevTribUF, "vDevTrib") : "") || undefined;
      result.vIBSUF = getDirectTxt(gIBSUF, "vIBSUF") || getTxt(gIBSUF, "vIBSUF") || undefined;
    }

    const gIBSMun = firstChildByTag(gIBSCBS, "gIBSMun") || getEl(gIBSCBS, "gIBSMun");
    if (gIBSMun) {
      const gRedMun = firstChildByTag(gIBSMun, "gRed") || getEl(gIBSMun, "gRed");
      const gDifMun = firstChildByTag(gIBSMun, "gDif") || getEl(gIBSMun, "gDif");
      const gDevTribMun = firstChildByTag(gIBSMun, "gDevTrib") || getEl(gIBSMun, "gDevTrib");
      result.pIBSMun = getDirectTxt(gIBSMun, "pIBSMun") || undefined;
      result.pIBSMunEfet = (gRedMun ? getDirectTxt(gRedMun, "pAliqEfet") : "") || getTxt(gIBSMun, "pAliqEfet") || undefined;
      result.pRedAliqMun = (gRedMun ? getDirectTxt(gRedMun, "pRedAliq") : "") || undefined;
      result.vDifMun = (gDifMun ? getDirectTxt(gDifMun, "vDif") : "") || undefined;
      result.vDevTribMun = (gDevTribMun ? getDirectTxt(gDevTribMun, "vDevTrib") : "") || undefined;
      result.vIBSMun = getDirectTxt(gIBSMun, "vIBSMun") || getTxt(gIBSMun, "vIBSMun") || undefined;
    }

    result.vIBS = getDirectTxt(gIBSCBS, "vIBS") || getDirectTxt(gIBSCBS, "vTotIBS") || undefined;

    const gCBS = firstChildByTag(gIBSCBS, "gCBS") || getEl(gIBSCBS, "gCBS");
    if (gCBS) {
      const gRedCBS = firstChildByTag(gCBS, "gRed") || getEl(gCBS, "gRed");
      const gDifCBS = firstChildByTag(gCBS, "gDif") || getEl(gCBS, "gDif");
      const gDevTribCBS = firstChildByTag(gCBS, "gDevTrib") || getEl(gCBS, "gDevTrib");
      result.pCBS = getDirectTxt(gCBS, "pCBS") || undefined;
      result.pCBSEfet = (gRedCBS ? getDirectTxt(gRedCBS, "pAliqEfet") : "") || getTxt(gCBS, "pAliqEfet") || undefined;
      result.pRedAliqCBS = (gRedCBS ? getDirectTxt(gRedCBS, "pRedAliq") : "") || undefined;
      result.vDifCBS = (gDifCBS ? getDirectTxt(gDifCBS, "vDif") : "") || undefined;
      result.vDevTribCBS = (gDevTribCBS ? getDirectTxt(gDevTribCBS, "vDevTrib") : "") || undefined;
      result.vCBS = getDirectTxt(gCBS, "vCBS") || getTxt(gCBS, "vCBS") || undefined;
    }

    // Fallbacks caso o layout traga os valores sem os subgrupos
    if (!result.vIBSUF) result.vIBSUF = getDirectTxt(gIBSCBS, "vIBSUF") || undefined;
    if (!result.vIBSMun) result.vIBSMun = getDirectTxt(gIBSCBS, "vIBSMun") || undefined;
    if (!result.vCBS) result.vCBS = getDirectTxt(gIBSCBS, "vCBS") || getDirectTxt(gIBSCBS, "vTotCBS") || undefined;
  }

  const gMono = firstChildByTag(el, "gIBSCBSMono") || (gIBSCBS ? firstChildByTag(gIBSCBS, "gIBSCBSMono") : null);
  if (gMono) {
    result.vTotIBSMonoItem =
      getTxt(gMono, "vTotIBSMonoItem") ||
      getTxt(gMono, "vIBSMono") ||
      getTxt(gMono, "vIBSMonoReten") ||
      getTxt(gMono, "vIBSMonoRet") ||
      undefined;
    result.vTotCBSMonoItem =
      getTxt(gMono, "vTotCBSMonoItem") ||
      getTxt(gMono, "vCBSMono") ||
      getTxt(gMono, "vCBSMonoReten") ||
      getTxt(gMono, "vCBSMonoRet") ||
      undefined;
    if (!result.vBC) {
      result.vBC =
        getTxt(gMono, "qBCMono") ||
        getTxt(gMono, "qBCMonoReten") ||
        getTxt(gMono, "qBCMonoRet") ||
        undefined;
    }
  }

  const gTransf = firstChildByTag(el, "gTransfCred");
  if (gTransf) {
    if (!result.vIBS) result.vIBS = getTxt(gTransf, "vIBS") || undefined;
    if (!result.vCBS) result.vCBS = getTxt(gTransf, "vCBS") || undefined;
  }

  const gEstorno = firstChildByTag(el, "gEstornoCred") || (gIBSCBS ? firstChildByTag(gIBSCBS, "gEstornoCred") : null);
  if (gEstorno) {
    result.vIBSEstCred = getTxt(gEstorno, "vIBSEstCred") || undefined;
    result.vCBSEstCred = getTxt(gEstorno, "vCBSEstCred") || undefined;
  }

  return result;
}

function parseIsItem(el: Element): IsItem {
  return {
    CST: getTxt(el, "CST") || getTxt(el, "CSTIS") || undefined,
    cClassTrib: getTxt(el, "cClassTrib") || getTxt(el, "cClassTribIS") || undefined,
    vBC: getTxt(el, "vBC") || getTxt(el, "vBCIS") || undefined,
    pIS: getTxt(el, "pIS") || undefined,
    vIS: getTxt(el, "vIS") || undefined,
  };
}

function parseIpi(el: Element): IpiGroup {
  const tributEl = getEl(el, "IPITrib");
  const ntEl = getEl(el, "IPINT");
  const src = tributEl || ntEl || el;
  return {
    CST: getTxt(src, "CST") || undefined,
    vBC: getTxt(src, "vBC") || undefined,
    pIPI: getTxt(src, "pIPI") || undefined,
    vIPI: getTxt(src, "vIPI") || undefined,
  };
}

function parsePis(el: Element): PisGroup {
  const variant = el.children[0];
  if (!variant) return { CST: "" };
  return {
    CST: getTxt(variant, "CST"),
    vBC: getTxt(variant, "vBC") || undefined,
    pPIS: getTxt(variant, "pPIS") || undefined,
    vPIS: getTxt(variant, "vPIS") || undefined,
  };
}

function parseCofins(el: Element): CofinsGroup {
  const variant = el.children[0];
  if (!variant) return { CST: "" };
  return {
    CST: getTxt(variant, "CST"),
    vBC: getTxt(variant, "vBC") || undefined,
    pCOFINS: getTxt(variant, "pCOFINS") || undefined,
    vCOFINS: getTxt(variant, "vCOFINS") || undefined,
  };
}

function parseTotal(el: Element): Total {
  const icmsTotEl = requireEl(el, "ICMSTot", "total");
  const ibsCbsTotEl = firstChildByTag(el, "IBSCBSTot") || getEl(el, "IBSCBSTot");
  const isTotEl = firstChildByTag(el, "ISTot") || getEl(el, "ISTot");
  return {
    ICMSTot: parseICMSTot(icmsTotEl),
    IBSCBSTot: ibsCbsTotEl ? parseIbsCbsTot(ibsCbsTotEl) : undefined,
    ISTot: isTotEl ? parseIsTot(isTotEl) : undefined,
    vNFTot: getTxt(el, "vNFTot") || undefined,
  };
}

function parseIbsCbsTot(el: Element): IbsCbsTot {
  const gIBSEl = firstChildByTag(el, "gIBS") || getEl(el, "gIBS");
  const gCBSEl = firstChildByTag(el, "gCBS") || getEl(el, "gCBS");
  const gMonoEl = firstChildByTag(el, "gMono") || getEl(el, "gMono");
  const gEstornoEl = firstChildByTag(el, "gEstornoCred") || getEl(el, "gEstornoCred");

  let gIBS: IbsCbsTot["gIBS"];
  if (gIBSEl) {
    const gIBSUFEl = firstChildByTag(gIBSEl, "gIBSUF") || getEl(gIBSEl, "gIBSUF");
    // Totais usam gIBSUFTot / gIBSMunTot em algumas versões
    const gIBSUFTot = firstChildByTag(gIBSEl, "gIBSUFTot") || getEl(gIBSEl, "gIBSUFTot") || gIBSUFEl;
    const gIBSMunEl = firstChildByTag(gIBSEl, "gIBSMun") || getEl(gIBSEl, "gIBSMun");
    const gIBSMunTot = firstChildByTag(gIBSEl, "gIBSMunTot") || getEl(gIBSEl, "gIBSMunTot") || gIBSMunEl;
    gIBS = {
      gIBSUF: gIBSUFTot
        ? {
            vDif: getTxt(gIBSUFTot, "vDif") || undefined,
            vDevTrib: getTxt(gIBSUFTot, "vDevTrib") || undefined,
            vIBSUF: getTxt(gIBSUFTot, "vIBSUF") || undefined,
          }
        : undefined,
      gIBSMun: gIBSMunTot
        ? {
            vDif: getTxt(gIBSMunTot, "vDif") || undefined,
            vDevTrib: getTxt(gIBSMunTot, "vDevTrib") || undefined,
            vIBSMun: getTxt(gIBSMunTot, "vIBSMun") || undefined,
          }
        : undefined,
      vIBS: getDirectTxt(gIBSEl, "vIBS") || getTxt(gIBSEl, "vIBS") || undefined,
      vCredPres: getDirectTxt(gIBSEl, "vCredPres") || getTxt(gIBSEl, "vCredPres") || undefined,
      vCredPresCondSus: getDirectTxt(gIBSEl, "vCredPresCondSus") || getTxt(gIBSEl, "vCredPresCondSus") || undefined,
    };
  }

  let gCBS: IbsCbsTot["gCBS"];
  if (gCBSEl) {
    gCBS = {
      vDif: getTxt(gCBSEl, "vDif") || undefined,
      vDevTrib: getTxt(gCBSEl, "vDevTrib") || undefined,
      vCBS: getTxt(gCBSEl, "vCBS") || undefined,
      vCredPres: getTxt(gCBSEl, "vCredPres") || undefined,
      vCredPresCondSus: getTxt(gCBSEl, "vCredPresCondSus") || undefined,
    };
  }

  let gMono: IbsCbsTot["gMono"];
  if (gMonoEl) {
    gMono = {
      vIBSMono: getTxt(gMonoEl, "vIBSMono") || undefined,
      vCBSMono: getTxt(gMonoEl, "vCBSMono") || undefined,
      vIBSMonoReten: getTxt(gMonoEl, "vIBSMonoReten") || undefined,
      vCBSMonoReten: getTxt(gMonoEl, "vCBSMonoReten") || undefined,
      vIBSMonoRet: getTxt(gMonoEl, "vIBSMonoRet") || undefined,
      vCBSMonoRet: getTxt(gMonoEl, "vCBSMonoRet") || undefined,
    };
  }

  let gEstornoCred: IbsCbsTot["gEstornoCred"];
  if (gEstornoEl) {
    gEstornoCred = {
      vIBSEstCred: getTxt(gEstornoEl, "vIBSEstCred") || undefined,
      vCBSEstCred: getTxt(gEstornoEl, "vCBSEstCred") || undefined,
    };
  }

  return {
    vBCIBSCBS: getDirectTxt(el, "vBCIBSCBS") || getTxt(el, "vBCIBSCBS") || undefined,
    gIBS,
    gCBS,
    gMono,
    gEstornoCred,
  };
}

function parseIsTot(el: Element): IsTot {
  return {
    vIS: getTxt(el, "vIS") || undefined,
  };
}

function parseICMSTot(el: Element): ICMSTot {
  return {
    vBC: getTxt(el, "vBC"),
    vICMS: getTxt(el, "vICMS"),
    vICMSDeson: getTxt(el, "vICMSDeson"),
    vFCP: getTxt(el, "vFCP"),
    vBCST: getTxt(el, "vBCST"),
    vST: getTxt(el, "vST"),
    vFCPST: getTxt(el, "vFCPST"),
    vFCPSTRet: getTxt(el, "vFCPSTRet"),
    vProd: getTxt(el, "vProd"),
    vFrete: getTxt(el, "vFrete"),
    vSeg: getTxt(el, "vSeg"),
    vDesc: getTxt(el, "vDesc"),
    vII: getTxt(el, "vII"),
    vIPI: getTxt(el, "vIPI"),
    vIPIDevol: getTxt(el, "vIPIDevol"),
    vPIS: getTxt(el, "vPIS"),
    vCOFINS: getTxt(el, "vCOFINS"),
    vOutro: getTxt(el, "vOutro"),
    vNF: getTxt(el, "vNF"),
    vTotTrib: getTxt(el, "vTotTrib") || undefined,
  };
}

function parseTransp(el: Element): Transp {
  const transportaEl = getEl(el, "transporta");
  // <vol> são filhos diretos de <transp>. Usar getElementsByTagName puro
  // pode capturar <vol> aninhados em outros contextos; filtramos pelo pai.
  const volEls = getElAll(el, "vol").filter((v) => v.parentElement === el);
  const veicTranspEl = getEl(el, "veicTransp");
  return {
    modFrete: getTxt(el, "modFrete"),
    transporta: transportaEl ? parseTransporta(transportaEl) : undefined,
    vol: volEls.length > 0 ? volEls.map(parseVol) : undefined,
    veicTransp: veicTranspEl ? parseVeicTransp(veicTranspEl) : undefined,
  };
}

function parseVeicTransp(el: Element): VeicTransp {
  return {
    placa: getTxt(el, "placa"),
    UF: getTxt(el, "UF"),
    RNTRC: getTxt(el, "RNTRC") || undefined,
  };
}

function parseTransporta(el: Element): Transporta {
  return {
    CNPJ: getTxt(el, "CNPJ") || undefined,
    CPF: getTxt(el, "CPF") || undefined,
    xNome: getTxt(el, "xNome") || undefined,
    IE: getTxt(el, "IE") || undefined,
    xEnder: getTxt(el, "xEnder") || undefined,
    xMun: getTxt(el, "xMun") || undefined,
    UF: getTxt(el, "UF") || undefined,
  };
}

function parseVol(el: Element): Vol {
  return {
    qVol: getTxt(el, "qVol") || undefined,
    esp: getTxt(el, "esp") || undefined,
    marca: getTxt(el, "marca") || undefined,
    nVol: getTxt(el, "nVol") || undefined,
    pesoL: getTxt(el, "pesoL") || undefined,
    pesoB: getTxt(el, "pesoB") || undefined,
  };
}

function parseCobr(el: Element): Cobr {
  const fatEl = getEl(el, "fat");
  const dupEls = getElAll(el, "dup");
  return {
    fat: fatEl ? parseFat(fatEl) : undefined,
    dup: dupEls.length > 0 ? dupEls.map(parseDup) : undefined,
  };
}

function parseFat(el: Element): Fatura {
  return {
    nFat: getTxt(el, "nFat") || undefined,
    vOrig: getTxt(el, "vOrig") || undefined,
    vDesc: getTxt(el, "vDesc") || undefined,
    vLiq: getTxt(el, "vLiq") || undefined,
  };
}

function parseDup(el: Element): Duplicata {
  return {
    nDup: getTxt(el, "nDup"),
    dVenc: getTxt(el, "dVenc"),
    vDup: getTxt(el, "vDup"),
  };
}

function parsePag(el: Element): Pag {
  const detPagEls = getElAll(el, "detPag");
  return {
    detPag: detPagEls.map((dp) => ({
      tPag: getTxt(dp, "tPag"),
      vPag: getTxt(dp, "vPag"),
    })),
  };
}

function parseInfAdic(el: Element): InfAdic {
  return {
    infAdFisco: getTxt(el, "infAdFisco") || undefined,
    infCpl: getTxt(el, "infCpl") || undefined,
  };
}

function parseProtNFe(el: Element): ProtNFe {
  const infProtEl = requireEl(el, "infProt", "protNFe");
  return {
    infProt: {
      tpAmb: getTxt(infProtEl, "tpAmb"),
      verAplic: getTxt(infProtEl, "verAplic"),
      chNFe: getTxt(infProtEl, "chNFe"),
      dhRecbto: getTxt(infProtEl, "dhRecbto"),
      nProt: getTxt(infProtEl, "nProt"),
      digVal: getTxt(infProtEl, "digVal"),
      cStat: getTxt(infProtEl, "cStat"),
      xMotivo: getTxt(infProtEl, "xMotivo"),
    },
  };
}

// ============================================================
// CT-e Parser
// ============================================================

function parseCte(doc: Document): Cte {
  const infCteEl = getEl(doc.documentElement, "infCte");
  if (!infCteEl) throw new Error("Documento detectado como CT-e, mas o elemento infCte não foi encontrado.");

  const protCTeEl = getEl(doc.documentElement, "protCTe");

  return {
    infCte: parseInfCte(infCteEl),
    protCTe: protCTeEl ? parseProtCTe(protCTeEl) : undefined,
  };
}

function parseInfCte(el: Element): InfCte {
  const ideEl = requireEl(el, "ide", "infCte");
  const complEl = getEl(el, "compl");
  const emitEl = requireEl(el, "emit", "infCte");
  const remEl = getEl(el, "rem");
  const expedEl = getEl(el, "exped");
  const recebEl = getEl(el, "receb");
  const destEl = getEl(el, "dest");
  const vPrestEl = requireEl(el, "vPrest", "infCte");
  const impEl = requireEl(el, "imp", "infCte");
  const infCTeNormEl = getEl(el, "infCTeNorm");
  const infAdicEl = getEl(el, "infAdic");

  return {
    id: el.getAttribute("Id") || "",
    versao: el.getAttribute("versao") || "",
    ide: parseIdeCte(ideEl),
    compl: complEl ? parseComplCte(complEl) : undefined,
    emit: parseEmitCte(emitEl),
    rem: remEl ? parsePartyCte(remEl) : undefined,
    exped: expedEl ? parsePartyCte(expedEl) : undefined,
    receb: recebEl ? parsePartyCte(recebEl) : undefined,
    dest: destEl ? parsePartyCte(destEl) : undefined,
    vPrest: parseVPrest(vPrestEl),
    imp: parseImpCte(impEl),
    infCTeNorm: infCTeNormEl ? parseInfCTeNorm(infCTeNormEl) : undefined,
    infAdic: infAdicEl ? { infAdFisco: getTxt(infAdicEl, "infAdFisco") || undefined, infCpl: getTxt(infAdicEl, "infCpl") || undefined } : undefined,
  };
}

function parseIdeCte(el: Element): IdeCte {
  return {
    cUF: getTxt(el, "cUF"),
    cCT: getTxt(el, "cCT"),
    CFOP: getTxt(el, "CFOP"),
    natOp: getTxt(el, "natOp"),
    mod: getTxt(el, "mod"),
    serie: getTxt(el, "serie"),
    nCT: getTxt(el, "nCT"),
    dhEmi: getTxt(el, "dhEmi"),
    tpImp: getTxt(el, "tpImp"),
    tpEmis: getTxt(el, "tpEmis"),
    cDV: getTxt(el, "cDV"),
    tpAmb: getTxt(el, "tpAmb"),
    tpCTe: getTxt(el, "tpCTe"),
    procEmi: getTxt(el, "procEmi"),
    verProc: getTxt(el, "verProc"),
    cMunEnv: getTxt(el, "cMunEnv"),
    xMunEnv: getTxt(el, "xMunEnv"),
    UFEnv: getTxt(el, "UFEnv"),
    modal: getTxt(el, "modal"),
    tpServ: getTxt(el, "tpServ"),
    cMunIni: getTxt(el, "cMunIni"),
    xMunIni: getTxt(el, "xMunIni"),
    UFIni: getTxt(el, "UFIni"),
    cMunFim: getTxt(el, "cMunFim"),
    xMunFim: getTxt(el, "xMunFim"),
    UFFim: getTxt(el, "UFFim"),
  };
}

function parseComplCte(el: Element): ComplCte {
  return {
    xCaracAd: getTxt(el, "xCaracAd") || undefined,
    xCaracSer: getTxt(el, "xCaracSer") || undefined,
    xEmi: getTxt(el, "xEmi") || undefined,
    xObs: getTxt(el, "xObs") || undefined,
  };
}

function parseEmitCte(el: Element): EmitCte {
  const enderEl = requireEl(el, "enderEmit", "emit");
  return {
    CNPJ: getTxt(el, "CNPJ"),
    IE: getTxt(el, "IE"),
    xNome: getTxt(el, "xNome"),
    xFant: getTxt(el, "xFant") || undefined,
    enderEmit: parseEndereco(enderEl),
  };
}

function parsePartyCte(el: Element): PartyCte {
  // The address element name varies: enderReme, enderExped, enderReceb, enderDest, etc.
  const enderNames = ["enderReme", "enderExped", "enderReceb", "enderDest", "enderToma"];
  let enderEl: Element | null = null;
  for (const name of enderNames) {
    enderEl = getEl(el, name);
    if (enderEl) break;
  }
  if (!enderEl) {
    // Fallback: try to find any ender* element
    for (let i = 0; i < el.children.length; i++) {
      if (el.children[i].tagName.startsWith("ender")) {
        enderEl = el.children[i];
        break;
      }
    }
  }

  return {
    CNPJ: getTxt(el, "CNPJ") || undefined,
    CPF: getTxt(el, "CPF") || undefined,
    IE: getTxt(el, "IE") || undefined,
    xNome: getTxt(el, "xNome"),
    xFant: getTxt(el, "xFant") || undefined,
    fone: getTxt(el, "fone") || undefined,
    endereco: enderEl ? parseEndereco(enderEl) : { xLgr: "", nro: "", xBairro: "", cMun: "", xMun: "", UF: "", CEP: "" },
    email: getTxt(el, "email") || undefined,
  };
}

function parseVPrest(el: Element): VPrest {
  const compEls = getElAll(el, "Comp");
  return {
    vTPrest: getTxt(el, "vTPrest"),
    vRec: getTxt(el, "vRec"),
    comp: compEls.length > 0 ? compEls.map((c) => ({
      xNome: getTxt(c, "xNome"),
      vComp: getTxt(c, "vComp"),
    })) : undefined,
  };
}

function parseImpCte(el: Element): ImpCte {
  const icmsEl = firstChildByTag(el, "ICMS") || getEl(el, "ICMS");
  const variant = icmsEl?.children[0];
  const ibsCbsEl = firstChildByTag(el, "IBSCBS") || getEl(el, "IBSCBS");

  const icms: IcmsCte = variant ? {
    CST: getTxt(variant, "CST"),
    vBC: getTxt(variant, "vBC") || undefined,
    pICMS: getTxt(variant, "pICMS") || undefined,
    vICMS: getTxt(variant, "vICMS") || undefined,
    pRedBC: getTxt(variant, "pRedBC") || undefined,
  } : { CST: "" };

  return {
    ICMS: icms,
    vTotTrib: getDirectTxt(el, "vTotTrib") || getTxt(el, "vTotTrib") || undefined,
    IBSCBS: ibsCbsEl ? parseIbsCbs(ibsCbsEl) : undefined,
    vTotDFe: getDirectTxt(el, "vTotDFe") || getTxt(el, "vTotDFe") || undefined,
  };
}

function parseInfCTeNorm(el: Element): InfCTeNorm {
  const infCargaEl = requireEl(el, "infCarga", "infCTeNorm");
  const infDocEl = getEl(el, "infDoc");
  const infModalEl = getEl(el, "infModal");

  return {
    infCarga: parseInfCarga(infCargaEl),
    infDoc: infDocEl ? parseInfDoc(infDocEl) : undefined,
    infModal: infModalEl ? parseInfModal(infModalEl) : undefined,
  };
}

function parseInfCarga(el: Element): InfCarga {
  const infQEls = getElAll(el, "infQ");
  return {
    vCarga: getTxt(el, "vCarga") || undefined,
    proPred: getTxt(el, "proPred"),
    xOutCat: getTxt(el, "xOutCat") || undefined,
    infQ: infQEls.map((q) => ({
      cUnid: getTxt(q, "cUnid"),
      tpMed: getTxt(q, "tpMed"),
      qCarga: getTxt(q, "qCarga"),
    })),
  };
}

function parseInfDoc(el: Element): InfDoc {
  const infNFeEls = getElAll(el, "infNFe");
  const infOutrosEls = getElAll(el, "infOutros");
  return {
    infNFe: infNFeEls.length > 0 ? infNFeEls.map((n) => ({ chave: getTxt(n, "chave") })) : undefined,
    infOutros: infOutrosEls.length > 0 ? infOutrosEls.map((o) => ({
      tpDoc: getTxt(o, "tpDoc"),
      descOutros: getTxt(o, "descOutros") || undefined,
      nDoc: getTxt(o, "nDoc"),
      dEmi: getTxt(o, "dEmi") || undefined,
    })) : undefined,
  };
}

function parseInfModal(el: Element): InfModal {
  const rodoEl = getEl(el, "rodo");
  return {
    versaoModal: el.getAttribute("versaoModal") || "",
    rodo: rodoEl ? { RNTRC: getTxt(rodoEl, "RNTRC") } : undefined,
  };
}

function parseProtCTe(el: Element): ProtCTe {
  const infProtEl = requireEl(el, "infProt", "protCTe");
  return {
    infProt: {
      tpAmb: getTxt(infProtEl, "tpAmb"),
      verAplic: getTxt(infProtEl, "verAplic"),
      chCTe: getTxt(infProtEl, "chCTe"),
      dhRecbto: getTxt(infProtEl, "dhRecbto"),
      nProt: getTxt(infProtEl, "nProt"),
      digVal: getTxt(infProtEl, "digVal"),
      cStat: getTxt(infProtEl, "cStat"),
      xMotivo: getTxt(infProtEl, "xMotivo"),
    },
  };
}

// ============================================================
// NFS-e Parser
// ============================================================

function parseNfse(doc: Document): CompNfse {
  const root = doc.documentElement;
  const compNfseEl = getEl(root, "CompNfse");
  const container = compNfseEl || root;

  // Handle different tag name casing (Nfse vs NFSe)
  const nfseEl = getEl(container, "Nfse") || getEl(container, "NFSe");
  const searchBase = nfseEl || container;

  const infNfseEl = getEl(searchBase, "InfNfse") || getEl(searchBase, "InfNFSe");
  if (!infNfseEl) {
    throw new Error("Elemento Nfse ou InfNfse não encontrado no XML.");
  }

  return {
    nfse: { infNfse: parseInfNfse(infNfseEl) },
  };
}

function parseInfNfse(el: Element): InfNfse {
  const valoresNfseEl = getEl(el, "ValoresNfse");
  const prestadorEl = requireEl(el, "PrestadorServico", "InfNfse");
  const tomadorEl = getEl(el, "TomadorServico");
  const orgaoEl = getEl(el, "OrgaoGerador");
  const dpsEl = getEl(el, "DeclaracaoPrestacaoServico");
  // Some NFS-e formats have Servico as a direct child of InfNFSe
  const servicoEl = getEl(el, "Servico");

  // Build DPS – either from explicit DPS element or from top-level Servico
  let dps: DeclaracaoPrestacaoServico | undefined;
  if (dpsEl) {
    dps = parseDPS(dpsEl, servicoEl);
  } else if (servicoEl) {
    const identEl = getEl(prestadorEl, "IdentificacaoPrestador");
    dps = {
      infDeclaracaoPrestacaoServico: {
        servico: parseServico(servicoEl),
        prestador: {
          cnpj: identEl ? (getTxt(identEl, "Cnpj") || getTxt(identEl, "CpfCnpj")) : "",
        },
      },
    };
  }

  // Populate valoresNfse – prefer ValoresNfse element, fallback to Servico > Valores
  let valoresNfse: ValoresNfse;
  if (valoresNfseEl) {
    valoresNfse = parseValoresNfse(valoresNfseEl);
  } else if (servicoEl) {
    const valoresEl = getEl(servicoEl, "Valores");
    valoresNfse = valoresEl ? {
      baseCalculo: getTxt(valoresEl, "ValorServicos") || "0",
      aliquota: getTxt(valoresEl, "Aliquota") || undefined,
      valorIss: getTxt(valoresEl, "ValorIss") || undefined,
      valorLiquidoNfse: getTxt(valoresEl, "ValorLiquidoNfse") || "0",
    } : { baseCalculo: "0", valorLiquidoNfse: "0" };
  } else {
    valoresNfse = { baseCalculo: "0", valorLiquidoNfse: "0" };
  }

  return {
    numero: getTxt(el, "Numero"),
    codigoVerificacao: getTxt(el, "CodigoVerificacao"),
    dataEmissao: getTxt(el, "DataEmissao"),
    nfseSubstituida: getTxt(el, "NfseSubstituida") || undefined,
    outrasInformacoes: getTxt(el, "OutrasInformacoes") || undefined,
    valoresNfse,
    prestadorServico: parsePrestador(prestadorEl),
    tomadorServico: tomadorEl ? parseTomador(tomadorEl) : undefined,
    orgaoGerador: orgaoEl ? parseOrgaoGerador(orgaoEl) : undefined,
    declaracaoPrestacaoServico: dps,
  };
}

function parseValoresNfse(el: Element): ValoresNfse {
  return {
    baseCalculo: getTxt(el, "BaseCalculo"),
    aliquota: getTxt(el, "Aliquota") || undefined,
    valorIss: getTxt(el, "ValorIss") || undefined,
    valorLiquidoNfse: getTxt(el, "ValorLiquidoNfse"),
  };
}

function parseEnderecoNfse(el: Element): EnderecoNfse {
  return {
    endereco: getTxt(el, "Endereco") || undefined,
    numero: getTxt(el, "Numero") || undefined,
    complemento: getTxt(el, "Complemento") || undefined,
    bairro: getTxt(el, "Bairro") || undefined,
    codigoMunicipio: getTxt(el, "CodigoMunicipio") || undefined,
    uf: getTxt(el, "Uf") || undefined,
    cep: getTxt(el, "Cep") || undefined,
  };
}

function parseContato(el: Element): Contato {
  return {
    telefone: getTxt(el, "Telefone") || undefined,
    email: getTxt(el, "Email") || undefined,
  };
}

function parsePrestador(el: Element): PrestadorServico {
  const identEl = requireEl(el, "IdentificacaoPrestador", "PrestadorServico");
  const enderecoEl = getEl(el, "Endereco");
  const contatoEl = getEl(el, "Contato");
  return {
    identificacaoPrestador: {
      cnpj: getTxt(identEl, "Cnpj") || getTxt(identEl, "CpfCnpj"),
      inscricaoMunicipal: getTxt(identEl, "InscricaoMunicipal") || undefined,
    },
    razaoSocial: getTxt(el, "RazaoSocial"),
    nomeFantasia: getTxt(el, "NomeFantasia") || undefined,
    endereco: enderecoEl ? parseEnderecoNfse(enderecoEl) : { },
    contato: contatoEl ? parseContato(contatoEl) : undefined,
  };
}

function parseTomador(el: Element): TomadorServico {
  const identEl = getEl(el, "IdentificacaoTomador");
  const enderecoEl = getEl(el, "Endereco");
  const contatoEl = getEl(el, "Contato");
  return {
    identificacaoTomador: identEl ? {
      cnpj: getTxt(identEl, "Cnpj") || undefined,
      cpf: getTxt(identEl, "Cpf") || undefined,
      inscricaoMunicipal: getTxt(identEl, "InscricaoMunicipal") || undefined,
    } : undefined,
    razaoSocial: getTxt(el, "RazaoSocial"),
    endereco: enderecoEl ? parseEnderecoNfse(enderecoEl) : undefined,
    contato: contatoEl ? parseContato(contatoEl) : undefined,
  };
}

function parseOrgaoGerador(el: Element): OrgaoGerador {
  return {
    codigoMunicipio: getTxt(el, "CodigoMunicipio"),
    uf: getTxt(el, "Uf"),
  };
}

function parseDPS(el: Element, fallbackServicoEl?: Element | null): DeclaracaoPrestacaoServico {
  const infEl = getEl(el, "InfDeclaracaoPrestacaoServico");
  if (!infEl) {
    const svcEl = fallbackServicoEl;
    return {
      infDeclaracaoPrestacaoServico: {
        servico: svcEl ? parseServico(svcEl) : { valores: { valorServicos: "0" }, itemListaServico: "", discriminacao: "", codigoMunicipio: "" },
        prestador: { cnpj: "" },
      },
    };
  }

  const servicoEl = getEl(infEl, "Servico") || fallbackServicoEl;
  const prestadorEl = getEl(infEl, "Prestador");
  const tomadorEl = getEl(infEl, "Tomador");

  return {
    infDeclaracaoPrestacaoServico: {
      competencia: getTxt(infEl, "Competencia") || undefined,
      servico: servicoEl ? parseServico(servicoEl) : { valores: { valorServicos: "0" }, itemListaServico: "", discriminacao: "", codigoMunicipio: "" },
      prestador: prestadorEl ? {
        cnpj: getTxt(prestadorEl, "Cnpj") || getTxt(prestadorEl, "CpfCnpj"),
        inscricaoMunicipal: getTxt(prestadorEl, "InscricaoMunicipal") || undefined,
      } : { cnpj: "" },
      tomador: tomadorEl ? parseTomador(tomadorEl) : undefined,
      optanteSimplesNacional: getTxt(infEl, "OptanteSimplesNacional") || undefined,
      incentivoFiscal: getTxt(infEl, "IncentivoFiscal") || undefined,
    },
  };
}

function parseServico(el: Element): Servico {
  const valoresEl = requireEl(el, "Valores", "Servico");
  return {
    valores: parseValoresServico(valoresEl),
    itemListaServico: getTxt(el, "ItemListaServico"),
    codigoCnae: getTxt(el, "CodigoCnae") || undefined,
    codigoTributacaoMunicipio: getTxt(el, "CodigoTributacaoMunicipio") || undefined,
    discriminacao: getTxt(el, "Discriminacao"),
    codigoMunicipio: getTxt(el, "CodigoMunicipio"),
  };
}

// ============================================================
// NFS-e Padrão Nacional (SPED) Parser
// ============================================================

function parseSpedNfse(doc: Document): SpedCompNfse {
  const root = doc.documentElement;
  const infNFSeEl = getEl(root, "infNFSe");
  if (!infNFSeEl) {
    throw new Error("Documento detectado como NFS-e Padrão Nacional, mas o elemento infNFSe não foi encontrado.");
  }

  return {
    infNFSe: parseSpedInfNfse(infNFSeEl),
  };
}

function parseSpedInfNfse(el: Element) {
  const emitEl = firstChildByTag(el, "emit") || requireEl(el, "emit", "infNFSe");
  const valoresEl = firstChildByTag(el, "valores") || requireEl(el, "valores", "infNFSe");
  const ibsCbsEl = firstChildByTag(el, "IBSCBS");
  const dpsEl = firstChildByTag(el, "DPS") || getEl(el, "DPS");

  let dps: import("@/types/nfse").SpedDps | undefined;
  if (dpsEl) {
    dps = { infDPS: parseSpedInfDps(requireEl(dpsEl, "infDPS", "DPS")) };
  }

  const parsedIbsCbs = ibsCbsEl ? parseSpedIbsCbsNfse(ibsCbsEl) : undefined;
  const directVTotNF = getDirectTxt(el, "vTotNF") || undefined;
  const ibsCbs = parsedIbsCbs
    ? { ...parsedIbsCbs, vTotNF: parsedIbsCbs.vTotNF ?? directVTotNF }
    : directVTotNF
      ? { vTotNF: directVTotNF }
      : undefined;

  return {
    id: el.getAttribute("Id") || "",
    versao: el.parentElement?.getAttribute("versao") || "",
    nNFSe: getTxt(el, "nNFSe"),
    xLocEmi: getTxt(el, "xLocEmi") || "",
    xLocPrestacao: getTxt(el, "xLocPrestacao") || "",
    cLocIncid: getTxt(el, "cLocIncid") || "",
    xLocIncid: getTxt(el, "xLocIncid") || "",
    xTribNac: getTxt(el, "xTribNac") || "",
    verAplic: getTxt(el, "verAplic") || "",
    ambGer: getTxt(el, "ambGer") || "",
    tpEmis: getTxt(el, "tpEmis") || "",
    procEmi: getTxt(el, "procEmi") || "",
    cStat: getTxt(el, "cStat") || "",
    dhProc: getTxt(el, "dhProc") || "",
    nDFSe: getTxt(el, "nDFSe") || "",
    emit: parseSpedEmit(emitEl),
    valores: {
      vBC: getDirectTxt(valoresEl, "vBC") || undefined,
      pAliqAplic: getDirectTxt(valoresEl, "pAliqAplic") || undefined,
      vISSQN: getDirectTxt(valoresEl, "vISSQN") || undefined,
      vTotalRet: getDirectTxt(valoresEl, "vTotalRet") || undefined,
      vLiq: getTxt(valoresEl, "vLiq"),
    },
    IBSCBS: ibsCbs,
    dps,
  };
}

function parseSpedIbsCbsNfse(el: Element): SpedIbsCbsNfse {
  const valoresEl = firstChildByTag(el, "valores");
  const ufEl = valoresEl ? firstChildByTag(valoresEl, "uf") || firstChildByTag(valoresEl, "gUF") || getEl(valoresEl, "gUF") : null;
  const munEl = valoresEl ? firstChildByTag(valoresEl, "mun") || firstChildByTag(valoresEl, "gMun") || getEl(valoresEl, "gMun") : null;
  const fedEl = valoresEl ? firstChildByTag(valoresEl, "fed") || firstChildByTag(valoresEl, "gFed") || getEl(valoresEl, "gFed") : null;

  const totCibsEl = firstChildByTag(el, "totCIBS") || getEl(el, "totCIBS");
  const gIbsEl = totCibsEl ? firstChildByTag(totCibsEl, "gIBS") || getEl(totCibsEl, "gIBS") : null;
  const gIbsUfTotEl = gIbsEl ? firstChildByTag(gIbsEl, "gIBSUFTot") || firstChildByTag(gIbsEl, "gIBSUF") || getEl(gIbsEl, "gIBSUFTot") : null;
  const gIbsMunTotEl = gIbsEl ? firstChildByTag(gIbsEl, "gIBSMunTot") || firstChildByTag(gIbsEl, "gIBSMun") || getEl(gIbsEl, "gIBSMunTot") : null;
  const gIbsCredPresEl = gIbsEl ? firstChildByTag(gIbsEl, "gIBSCredPres") || getEl(gIbsEl, "gIBSCredPres") : null;

  const gCbsEl = totCibsEl ? firstChildByTag(totCibsEl, "gCBS") || getEl(totCibsEl, "gCBS") : null;
  const gCbsCredPresEl = gCbsEl ? firstChildByTag(gCbsEl, "gCBSCredPres") || getEl(gCbsEl, "gCBSCredPres") : null;

  return {
    cLocalidadeIncid: getDirectTxt(el, "cLocalidadeIncid") || undefined,
    xLocalidadeIncid: getDirectTxt(el, "xLocalidadeIncid") || undefined,
    pRedutor: getDirectTxt(el, "pRedutor") || undefined,
    vBC: (valoresEl ? getDirectTxt(valoresEl, "vBC") : "") || getTxt(el, "vBC") || undefined,
    pIBSUF: (ufEl ? getDirectTxt(ufEl, "pIBSUF") : "") || getTxt(el, "pIBSUF") || undefined,
    pIBSUFEfet: (ufEl ? getDirectTxt(ufEl, "pAliqEfetUF") || getDirectTxt(ufEl, "pAliqEfet") : "") || undefined,
    pRedAliqUF: (ufEl ? getDirectTxt(ufEl, "pRedAliqUF") || getDirectTxt(ufEl, "pRedAliq") : "") || undefined,
    pIBSMun: (munEl ? getDirectTxt(munEl, "pIBSMun") : "") || getTxt(el, "pIBSMun") || undefined,
    pIBSMunEfet: (munEl ? getDirectTxt(munEl, "pAliqEfetMun") || getDirectTxt(munEl, "pAliqEfet") : "") || undefined,
    pRedAliqMun: (munEl ? getDirectTxt(munEl, "pRedAliqMun") || getDirectTxt(munEl, "pRedAliq") : "") || undefined,
    pCBS: (fedEl ? getDirectTxt(fedEl, "pCBS") : "") || getTxt(el, "pCBS") || undefined,
    pCBSEfet: (fedEl ? getDirectTxt(fedEl, "pAliqEfetCBS") || getDirectTxt(fedEl, "pAliqEfet") : "") || undefined,
    pRedAliqCBS: (fedEl ? getDirectTxt(fedEl, "pRedAliqCBS") || getDirectTxt(fedEl, "pRedAliq") : "") || undefined,
    vTotNF: (totCibsEl ? getDirectTxt(totCibsEl, "vTotNF") : "") || getDirectTxt(el, "vTotNF") || undefined,
    vIBSTot: (gIbsEl ? getDirectTxt(gIbsEl, "vIBSTot") || getDirectTxt(gIbsEl, "vIBS") : "") || undefined,
    vIBSUF: (gIbsUfTotEl ? getDirectTxt(gIbsUfTotEl, "vIBSUF") : "") || undefined,
    vDifUF: (gIbsUfTotEl ? getDirectTxt(gIbsUfTotEl, "vDifUF") || getDirectTxt(gIbsUfTotEl, "vDif") : "") || undefined,
    vIBSMun: (gIbsMunTotEl ? getDirectTxt(gIbsMunTotEl, "vIBSMun") : "") || undefined,
    vDifMun: (gIbsMunTotEl ? getDirectTxt(gIbsMunTotEl, "vDifMun") || getDirectTxt(gIbsMunTotEl, "vDif") : "") || undefined,
    vCredPresIBS:
      (gIbsCredPresEl ? getDirectTxt(gIbsCredPresEl, "vCredPresIBS") || getDirectTxt(gIbsCredPresEl, "vCredPres") : "") ||
      (gIbsEl ? getDirectTxt(gIbsEl, "vCredPres") : "") ||
      undefined,
    vCBS: (gCbsEl ? getDirectTxt(gCbsEl, "vCBS") : "") || undefined,
    vDifCBS: (gCbsEl ? getDirectTxt(gCbsEl, "vDifCBS") || getDirectTxt(gCbsEl, "vDif") : "") || undefined,
    vCredPresCBS:
      (gCbsCredPresEl ? getDirectTxt(gCbsCredPresEl, "vCredPresCBS") || getDirectTxt(gCbsCredPresEl, "vCredPres") : "") ||
      (gCbsEl ? getDirectTxt(gCbsEl, "vCredPres") : "") ||
      undefined,
  };
}

function parseSpedIbsCbsDps(el: Element): SpedIbsCbsDps {
  const valoresEl = firstChildByTag(el, "valores");
  const tribEl = valoresEl ? firstChildByTag(valoresEl, "trib") || getEl(valoresEl, "trib") : null;
  const gIbsCbsEl = tribEl ? firstChildByTag(tribEl, "gIBSCBS") || getEl(tribEl, "gIBSCBS") : getEl(el, "gIBSCBS");

  return {
    finNFSe: getDirectTxt(el, "finNFSe") || undefined,
    indFinal: getDirectTxt(el, "indFinal") || undefined,
    cIndOp: getDirectTxt(el, "cIndOp") || undefined,
    tpOper: getDirectTxt(el, "tpOper") || undefined,
    indDest: getDirectTxt(el, "indDest") || undefined,
    CST: (gIbsCbsEl ? getDirectTxt(gIbsCbsEl, "CST") : "") || getDirectTxt(el, "CST") || undefined,
    cClassTrib: (gIbsCbsEl ? getDirectTxt(gIbsCbsEl, "cClassTrib") : "") || getDirectTxt(el, "cClassTrib") || undefined,
  };
}

function parseSpedEmit(el: Element) {
  const enderEl = requireEl(el, "enderNac", "emit");
  return {
    CNPJ: getTxt(el, "CNPJ"),
    xNome: getTxt(el, "xNome"),
    enderNac: {
      xLgr: getTxt(enderEl, "xLgr"),
      nro: getTxt(enderEl, "nro"),
      xCpl: getTxt(enderEl, "xCpl") || undefined,
      xBairro: getTxt(enderEl, "xBairro"),
      cMun: getTxt(enderEl, "cMun"),
      UF: getTxt(enderEl, "UF"),
      CEP: getTxt(enderEl, "CEP"),
    },
    fone: getTxt(el, "fone") || undefined,
    email: getTxt(el, "email") || undefined,
  };
}

function parseSpedInfDps(el: Element) {
  const prestEl = firstChildByTag(el, "prest") || requireEl(el, "prest", "infDPS");
  const tomaEl = firstChildByTag(el, "toma") || requireEl(el, "toma", "infDPS");
  const servEl = firstChildByTag(el, "serv") || requireEl(el, "serv", "infDPS");
  const valoresDpsEl = firstChildByTag(el, "valores") || requireEl(el, "valores", "infDPS");
  const ibsCbsEl = firstChildByTag(el, "IBSCBS");

  return {
    id: el.getAttribute("Id") || "",
    tpAmb: getTxt(el, "tpAmb"),
    dhEmi: getTxt(el, "dhEmi"),
    verAplic: getTxt(el, "verAplic"),
    serie: getTxt(el, "serie"),
    nDPS: getTxt(el, "nDPS"),
    dCompet: getTxt(el, "dCompet"),
    tpEmit: getTxt(el, "tpEmit"),
    cLocEmi: getTxt(el, "cLocEmi"),
    prest: parseSpedPrestador(prestEl),
    toma: parseSpedTomador(tomaEl),
    serv: parseSpedServico(servEl),
    valores: parseSpedValoresDps(valoresDpsEl),
    IBSCBS: ibsCbsEl ? parseSpedIbsCbsDps(ibsCbsEl) : undefined,
  };
}

function parseSpedPrestador(el: Element) {
  const regTribEl = getEl(el, "regTrib");
  return {
    CNPJ: getTxt(el, "CNPJ"),
    xNome: getTxt(el, "xNome") || undefined,
    fone: getTxt(el, "fone") || undefined,
    email: getTxt(el, "email") || undefined,
    regTrib: regTribEl ? {
      opSimpNac: getTxt(regTribEl, "opSimpNac"),
      regApTribSN: getTxt(regTribEl, "regApTribSN"),
      regEspTrib: getTxt(regTribEl, "regEspTrib"),
    } : undefined,
  };
}

function parseSpedTomador(el: Element) {
  const endEl = getEl(el, "end");
  let tomadorEnd;

  if (endEl) {
    const endNacEl = getEl(endEl, "endNac");
    tomadorEnd = {
      endNac: {
        cMun: getTxt(endNacEl!, "cMun") || "",
        CEP: getTxt(endNacEl!, "CEP") || "",
      },
      xLgr: getTxt(endEl, "xLgr"),
      nro: getTxt(endEl, "nro"),
      xCpl: getTxt(endEl, "xCpl") || undefined,
      xBairro: getTxt(endEl, "xBairro"),
    };
  }

  return {
    CNPJ: getTxt(el, "CNPJ") || undefined,
    CPF: getTxt(el, "CPF") || undefined,
    xNome: getTxt(el, "xNome"),
    end: tomadorEnd,
    email: getTxt(el, "email") || undefined,
  };
}

function parseSpedServico(el: Element) {
  const locPrestEl = requireEl(el, "locPrest", "serv");
  const cServEl = requireEl(el, "cServ", "serv");
  return {
    locPrest: {
      cLocPrestacao: getTxt(locPrestEl, "cLocPrestacao"),
    },
    cServ: {
      cTribNac: getTxt(cServEl, "cTribNac"),
      xDescServ: getTxt(cServEl, "xDescServ"),
    },
  };
}

function parseSpedValoresDps(el: Element) {
  const vServPrestEl = requireEl(el, "vServPrest", "valores");
  const tribEl = getEl(el, "trib");

  let trib;
  if (tribEl) {
    const tribMunEl = getEl(tribEl, "tribMun");
    const tribFedEl = getEl(tribEl, "tribFed");
    const totTribEl = getEl(tribEl, "totTrib");

    trib = {
      tribMun: {
        tribISSQN: getTxt(tribMunEl!, "tribISSQN"),
        tpRetISSQN: getTxt(tribMunEl!, "tpRetISSQN"),
      },
      tribFed: tribFedEl ? {
        piscofins: {
          CST: getTxt(getEl(tribFedEl, "piscofins") ?? tribFedEl, "CST"),
        },
      } : undefined,
      totTrib: totTribEl ? {
        pTotTribSN: getTxt(totTribEl, "pTotTribSN"),
      } : undefined,
    };
  }

  return {
    vServPrest: {
      vServ: getTxt(vServPrestEl, "vServ"),
    },
    trib,
  };
}

function parseValoresServico(el: Element): ValoresServico {
  return {
    valorServicos: getTxt(el, "ValorServicos"),
    valorDeducoes: getTxt(el, "ValorDeducoes") || undefined,
    valorPis: getTxt(el, "ValorPis") || undefined,
    valorCofins: getTxt(el, "ValorCofins") || undefined,
    valorInss: getTxt(el, "ValorInss") || undefined,
    valorIr: getTxt(el, "ValorIr") || undefined,
    valorCsll: getTxt(el, "ValorCsll") || undefined,
    issRetido: getTxt(el, "IssRetido") || undefined,
    valorIss: getTxt(el, "ValorIss") || undefined,
    valorIssRetido: getTxt(el, "ValorIssRetido") || undefined,
    outrasRetencoes: getTxt(el, "OutrasRetencoes") || undefined,
    baseCalculo: getTxt(el, "BaseCalculo") || undefined,
    aliquota: getTxt(el, "Aliquota") || undefined,
    valorLiquidoNfse: getTxt(el, "ValorLiquidoNfse") || undefined,
    descontoIncondicionado: getTxt(el, "DescontoIncondicionado") || undefined,
    descontoCondicionado: getTxt(el, "DescontoCondicionado") || undefined,
  };
}
