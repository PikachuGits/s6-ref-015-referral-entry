/**
 * 接口数据契约。
 *
 * 字段命名遵循工单【统一技术约定】：业务表统一含
 * id(UUID)、org_id、site_id、created_at、created_by、updated_at、deleted_at（软删除）。
 * 金额一律以「分」存整数，字段名以 _cents 结尾；比例用万分比 _bp 表示，避免浮点误差。
 */

export type AccountType = 'member' | 'external' | 'staff';

/** 核验状态：会员不需要核验；外部个人需核验通过后才结算奖励。 */
export type VerifyStatus = 'not_required' | 'unverified' | 'pending' | 'verified';

export type RuleStatus = 'active' | 'scheduled' | 'archived';

export interface BaseRecord {
  id: string;
  org_id: string;
  site_id: string;
  created_at: string;
  created_by: string;
  updated_at: string;
  deleted_at: string | null;
}

/** 规则里的计算示例，全部整数：合同金额（分）× 比例（万分比）= 奖励（分）。 */
export interface CalcExample {
  contract_amount_cents: number;
  rate_bp: number;
  reward_cents: number;
  note: string;
}

export interface RuleVersion extends BaseRecord {
  version: string;
  status: RuleStatus;
  effective_at: string;
  summary_md: string;
  calc_example: CalcExample;
}

export interface ReferralProfile extends BaseRecord {
  account_type: AccountType;
  registered: boolean;
  display_name: string;
  agreed_rule_version: string | null;
  agreed_at: string | null;
  verify_status: VerifyStatus;
  /** 提交后只回传脱敏值，不返回明文。 */
  masked_phone: string | null;
  masked_id_no: string | null;
  /** 已有新版本需要重新同意时为版本号，否则为 null。 */
  pending_rule_version: string | null;
}

export interface RulePageData {
  /** 顶部固定文案，规则页与入口页共用同一常量来源。 */
  pinned_notice: string;
  active: RuleVersion;
  scheduled: RuleVersion[];
  history: RuleVersion[];
  generated_at: string;
}

export interface ExternalRegisterInput {
  name: string;
  phone: string;
  sms_code: string;
  id_no: string;
}

export interface ExternalRegisterResult {
  masked_phone: string;
  masked_id_no: string;
  agreed_rule_version: string;
}

export interface MemberActivationResult {
  registered: boolean;
  agreed_rule_version: string;
  agreed_at: string;
  verify_status: VerifyStatus;
}

/** mock 接口统一返回 { data, error }，不 reject，调用方只需判空。 */
export interface ApiResult<T> {
  data: T | null;
  error: string | null;
}
