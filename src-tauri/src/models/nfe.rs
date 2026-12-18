use serde::{Deserialize, Serialize};
use super::common::Endereco;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Nfe {
    pub inf_nfe: InfNFe,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub prot_nfe: Option<ProtNFe>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InfNFe {
    pub id: String,
    pub versao: String,
    pub ide: Ide,
    pub emit: Emit,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dest: Option<Dest>,
    pub det: Vec<Det>,
    pub total: Total,
    pub transp: Transp,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub cobr: Option<Cobr>,
    pub pag: Pag,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inf_adic: Option<InfAdic>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Ide {
    pub c_uf: String,
    pub c_nf: String,
    pub nat_op: String,
    #[serde(rename = "mod")]
    pub mod_: String,
    pub serie: String,
    pub n_nf: String,
    pub dh_emi: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dh_sai_ent: Option<String>,
    pub tp_nf: String,
    pub id_dest: String,
    pub c_mun_fg: String,
    pub tp_imp: String,
    pub tp_emis: String,
    pub c_dv: String,
    pub tp_amb: String,
    pub fin_nfe: String,
    pub ind_final: String,
    pub ind_pres: String,
    pub proc_emi: String,
    pub ver_proc: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Emit {
    #[serde(rename = "CNPJ", skip_serializing_if = "Option::is_none")]
    pub cnpj: Option<String>,
    #[serde(rename = "CPF", skip_serializing_if = "Option::is_none")]
    pub cpf: Option<String>,
    pub x_nome: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x_fant: Option<String>,
    pub ender_emit: Endereco,
    #[serde(rename = "IE")]
    pub ie: String,
    #[serde(rename = "CRT")]
    pub crt: String,
    #[serde(rename = "CNAE", skip_serializing_if = "Option::is_none")]
    pub cnae: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Dest {
    #[serde(rename = "CNPJ", skip_serializing_if = "Option::is_none")]
    pub cnpj: Option<String>,
    #[serde(rename = "CPF", skip_serializing_if = "Option::is_none")]
    pub cpf: Option<String>,
    pub x_nome: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ender_dest: Option<Endereco>,
    pub ind_ie_dest: String,
    #[serde(rename = "IE", skip_serializing_if = "Option::is_none")]
    pub ie: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub email: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Det {
    pub n_item: String,
    pub prod: Prod,
    pub imposto: Imposto,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inf_ad_prod: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_item: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Prod {
    pub c_prod: String,
    pub c_ean: String,
    pub x_prod: String,
    #[serde(rename = "NCM")]
    pub ncm: String,
    #[serde(rename = "CFOP")]
    pub cfop: String,
    pub u_com: String,
    pub q_com: String,
    pub v_un_com: String,
    pub v_prod: String,
    pub c_ean_trib: String,
    pub u_trib: String,
    pub q_trib: String,
    pub v_un_trib: String,
    pub ind_tot: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_frete: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_seg: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_desc: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_outro: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub rastro: Option<Vec<Rastro>>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub med: Option<Med>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Rastro {
    pub n_lote: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub q_lote: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub d_fab: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub d_val: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub c_agreg: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Med {
    #[serde(rename = "cProdANVISA")]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub c_prod_anvisa: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x_motivo_isencao: Option<String>,
    #[serde(rename = "vPMC")]
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_pmc: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Imposto {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_tot_trib: Option<String>,
    #[serde(rename = "ICMS", skip_serializing_if = "Option::is_none")]
    pub icms: Option<IcmsGroup>,
    #[serde(rename = "IPI", skip_serializing_if = "Option::is_none")]
    pub ipi: Option<IpiGroup>,
    #[serde(rename = "PIS", skip_serializing_if = "Option::is_none")]
    pub pis: Option<PisGroup>,
    #[serde(rename = "COFINS", skip_serializing_if = "Option::is_none")]
    pub cofins: Option<CofinsGroup>,
    #[serde(rename = "IBSCBS", skip_serializing_if = "Option::is_none")]
    pub ibscbs: Option<IbsCbsItem>,
    #[serde(rename = "IS", skip_serializing_if = "Option::is_none")]
    pub is: Option<IsItem>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IcmsGroup {
    pub orig: String,
    #[serde(rename = "CST", skip_serializing_if = "Option::is_none")]
    pub cst: Option<String>,
    #[serde(rename = "CSOSN", skip_serializing_if = "Option::is_none")]
    pub csosn: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_bc: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub p_icms: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_icms: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_bcst: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub p_icmsst: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_icmsst: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_icms_deson: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub mot_des_icms: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub p_red_bc: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IbsCbsItem {
    #[serde(rename = "CST", skip_serializing_if = "Option::is_none")]
    pub cst: Option<String>,
    #[serde(rename = "cClassTrib", skip_serializing_if = "Option::is_none")]
    pub c_class_trib: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ind_doacao: Option<String>,
    #[serde(rename = "vBC", skip_serializing_if = "Option::is_none")]
    pub v_bc: Option<String>,
    #[serde(rename = "pIBSUF", skip_serializing_if = "Option::is_none")]
    pub p_ibsuf: Option<String>,
    #[serde(rename = "pIBSUFEfet", skip_serializing_if = "Option::is_none")]
    pub p_ibsuf_efet: Option<String>,
    #[serde(rename = "pRedAliqUF", skip_serializing_if = "Option::is_none")]
    pub p_red_aliq_uf: Option<String>,
    #[serde(rename = "vDifUF", skip_serializing_if = "Option::is_none")]
    pub v_dif_uf: Option<String>,
    #[serde(rename = "vDevTribUF", skip_serializing_if = "Option::is_none")]
    pub v_dev_trib_uf: Option<String>,
    #[serde(rename = "vIBSUF", skip_serializing_if = "Option::is_none")]
    pub v_ibsuf: Option<String>,
    #[serde(rename = "pIBSMun", skip_serializing_if = "Option::is_none")]
    pub p_ibsmun: Option<String>,
    #[serde(rename = "pIBSMunEfet", skip_serializing_if = "Option::is_none")]
    pub p_ibsmun_efet: Option<String>,
    #[serde(rename = "pRedAliqMun", skip_serializing_if = "Option::is_none")]
    pub p_red_aliq_mun: Option<String>,
    #[serde(rename = "vDifMun", skip_serializing_if = "Option::is_none")]
    pub v_dif_mun: Option<String>,
    #[serde(rename = "vDevTribMun", skip_serializing_if = "Option::is_none")]
    pub v_dev_trib_mun: Option<String>,
    #[serde(rename = "vIBSMun", skip_serializing_if = "Option::is_none")]
    pub v_ibsmun: Option<String>,
    #[serde(rename = "vIBS", skip_serializing_if = "Option::is_none")]
    pub v_ibs: Option<String>,
    #[serde(rename = "pCBS", skip_serializing_if = "Option::is_none")]
    pub p_cbs: Option<String>,
    #[serde(rename = "pCBSEfet", skip_serializing_if = "Option::is_none")]
    pub p_cbs_efet: Option<String>,
    #[serde(rename = "pRedAliqCBS", skip_serializing_if = "Option::is_none")]
    pub p_red_aliq_cbs: Option<String>,
    #[serde(rename = "vDifCBS", skip_serializing_if = "Option::is_none")]
    pub v_dif_cbs: Option<String>,
    #[serde(rename = "vDevTribCBS", skip_serializing_if = "Option::is_none")]
    pub v_dev_trib_cbs: Option<String>,
    #[serde(rename = "vCBS", skip_serializing_if = "Option::is_none")]
    pub v_cbs: Option<String>,
    #[serde(rename = "vTotIBSMonoItem", skip_serializing_if = "Option::is_none")]
    pub v_tot_ibs_mono_item: Option<String>,
    #[serde(rename = "vTotCBSMonoItem", skip_serializing_if = "Option::is_none")]
    pub v_tot_cbs_mono_item: Option<String>,
    #[serde(rename = "vIBSEstCred", skip_serializing_if = "Option::is_none")]
    pub v_ibs_est_cred: Option<String>,
    #[serde(rename = "vCBSEstCred", skip_serializing_if = "Option::is_none")]
    pub v_cbs_est_cred: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IsItem {
    #[serde(rename = "CST", skip_serializing_if = "Option::is_none")]
    pub cst: Option<String>,
    #[serde(rename = "cClassTrib", skip_serializing_if = "Option::is_none")]
    pub c_class_trib: Option<String>,
    #[serde(rename = "vBC", skip_serializing_if = "Option::is_none")]
    pub v_bc: Option<String>,
    #[serde(rename = "pIS", skip_serializing_if = "Option::is_none")]
    pub p_is: Option<String>,
    #[serde(rename = "vIS", skip_serializing_if = "Option::is_none")]
    pub v_is: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IpiGroup {
    #[serde(rename = "CST", skip_serializing_if = "Option::is_none")]
    pub cst: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_bc: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub p_ipi: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_ipi: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PisGroup {
    #[serde(rename = "CST")]
    pub cst: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_bc: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub p_pis: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_pis: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CofinsGroup {
    #[serde(rename = "CST")]
    pub cst: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_bc: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub p_cofins: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_cofins: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Total {
    #[serde(rename = "ICMSTot")]
    pub icms_tot: ICMSTot,
    #[serde(rename = "IBSCBSTot", skip_serializing_if = "Option::is_none")]
    pub ibscbs_tot: Option<IbsCbsTot>,
    #[serde(rename = "ISTot", skip_serializing_if = "Option::is_none")]
    pub is_tot: Option<IsTot>,
    #[serde(rename = "vNFTot", skip_serializing_if = "Option::is_none")]
    pub v_nf_tot: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IbsCbsTot {
    #[serde(rename = "vBCIBSCBS", skip_serializing_if = "Option::is_none")]
    pub v_bcibscbs: Option<String>,
    #[serde(rename = "gIBS", skip_serializing_if = "Option::is_none")]
    pub g_ibs: Option<GIbsTot>,
    #[serde(rename = "gCBS", skip_serializing_if = "Option::is_none")]
    pub g_cbs: Option<GCbsTot>,
    #[serde(rename = "gMono", skip_serializing_if = "Option::is_none")]
    pub g_mono: Option<GMonoTot>,
    #[serde(rename = "gEstornoCred", skip_serializing_if = "Option::is_none")]
    pub g_estorno_cred: Option<GEstornoCredTot>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GIbsTot {
    #[serde(rename = "gIBSUF", skip_serializing_if = "Option::is_none")]
    pub g_ibsuf: Option<GIbsUfMunTot>,
    #[serde(rename = "gIBSMun", skip_serializing_if = "Option::is_none")]
    pub g_ibsmun: Option<GIbsUfMunTot>,
    #[serde(rename = "vIBS", skip_serializing_if = "Option::is_none")]
    pub v_ibs: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_cred_pres: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_cred_pres_cond_sus: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GIbsUfMunTot {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_dif: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_dev_trib: Option<String>,
    #[serde(rename = "vIBSUF", skip_serializing_if = "Option::is_none")]
    pub v_ibsuf: Option<String>,
    #[serde(rename = "vIBSMun", skip_serializing_if = "Option::is_none")]
    pub v_ibsmun: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GCbsTot {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_dif: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_dev_trib: Option<String>,
    #[serde(rename = "vCBS", skip_serializing_if = "Option::is_none")]
    pub v_cbs: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_cred_pres: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_cred_pres_cond_sus: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GMonoTot {
    #[serde(rename = "vIBSMono", skip_serializing_if = "Option::is_none")]
    pub v_ibs_mono: Option<String>,
    #[serde(rename = "vCBSMono", skip_serializing_if = "Option::is_none")]
    pub v_cbs_mono: Option<String>,
    #[serde(rename = "vIBSMonoReten", skip_serializing_if = "Option::is_none")]
    pub v_ibs_mono_reten: Option<String>,
    #[serde(rename = "vCBSMonoReten", skip_serializing_if = "Option::is_none")]
    pub v_cbs_mono_reten: Option<String>,
    #[serde(rename = "vIBSMonoRet", skip_serializing_if = "Option::is_none")]
    pub v_ibs_mono_ret: Option<String>,
    #[serde(rename = "vCBSMonoRet", skip_serializing_if = "Option::is_none")]
    pub v_cbs_mono_ret: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GEstornoCredTot {
    #[serde(rename = "vIBSEstCred", skip_serializing_if = "Option::is_none")]
    pub v_ibs_est_cred: Option<String>,
    #[serde(rename = "vCBSEstCred", skip_serializing_if = "Option::is_none")]
    pub v_cbs_est_cred: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IsTot {
    #[serde(rename = "vIS", skip_serializing_if = "Option::is_none")]
    pub v_is: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ICMSTot {
    pub v_bc: String,
    pub v_icms: String,
    pub v_icms_deson: String,
    pub v_fcp: String,
    pub v_bcst: String,
    pub v_st: String,
    pub v_fcpst: String,
    pub v_fcpst_ret: String,
    pub v_prod: String,
    pub v_frete: String,
    pub v_seg: String,
    pub v_desc: String,
    pub v_ii: String,
    pub v_ipi: String,
    pub v_ipi_devol: String,
    pub v_pis: String,
    pub v_cofins: String,
    pub v_outro: String,
    pub v_nf: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_tot_trib: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Transp {
    pub mod_frete: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub transporta: Option<Transporta>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub vol: Option<Vec<Vol>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Transporta {
    #[serde(rename = "CNPJ", skip_serializing_if = "Option::is_none")]
    pub cnpj: Option<String>,
    #[serde(rename = "CPF", skip_serializing_if = "Option::is_none")]
    pub cpf: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x_nome: Option<String>,
    #[serde(rename = "IE", skip_serializing_if = "Option::is_none")]
    pub ie: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x_ender: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub x_mun: Option<String>,
    #[serde(rename = "UF", skip_serializing_if = "Option::is_none")]
    pub uf: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Vol {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub q_vol: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub esp: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub marca: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub n_vol: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub peso_l: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub peso_b: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Cobr {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fat: Option<Fatura>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dup: Option<Vec<Duplicata>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Fatura {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub n_fat: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_orig: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_desc: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub v_liq: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Duplicata {
    pub n_dup: String,
    pub d_venc: String,
    pub v_dup: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Pag {
    pub det_pag: Vec<DetPag>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DetPag {
    pub t_pag: String,
    pub v_pag: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InfAdic {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inf_ad_fisco: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub inf_cpl: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProtNFe {
    pub inf_prot: InfProt,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InfProt {
    pub tp_amb: String,
    pub ver_aplic: String,
    pub ch_nfe: String,
    pub dh_recbto: String,
    pub n_prot: String,
    pub dig_val: String,
    pub c_stat: String,
    pub x_motivo: String,
}
