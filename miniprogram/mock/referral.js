"use strict";
/**
 * mock 数据与接口桩。
 *
 * 本单【本单范围】要求「接口先用 mock」，依赖工单 S3-MINI（会员小程序 v1）与
 * S2-IAM（身份、角色与数据范围）尚未就绪。真实对接点见 README「对接点」一节：
 *   - 账号类型与登录态：S3-MINI 登录态 / S2-IAM 账号类型判定
 *   - 规则版本与 summary_md：规则版本服务
 *   - 登记提交：转介绍登记接口
 *
 * 全部为虚构数据：姓名、手机号、证件号均为示例值，证件号校验位不成立，
 * 不含任何真实个人信息或客户名称。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.RULE_VERSIONS = exports.SCENARIO_LABELS = exports.DEFAULT_SCENARIO = exports.PINNED_NOTICE = void 0;
exports.normalizeScenario = normalizeScenario;
exports.getReferralProfile = getReferralProfile;
exports.getRulePage = getRulePage;
exports.submitExternalRegistration = submitExternalRegistration;
exports.submitMemberActivation = submitMemberActivation;
exports.ruleExampleIsConsistent = ruleExampleIsConsistent;
const referral_logic_1 = require("../utils/referral-logic");
/** 顶部固定文案：规则页固定展示，入口页同意文案也引用同一常量。 */
exports.PINNED_NOTICE = '归属以首次报备为准';
exports.DEFAULT_SCENARIO = 'unregistered_member';
exports.SCENARIO_LABELS = [
    { value: 'unregistered_member', label: '未登记（会员一键开通）' },
    { value: 'external_form', label: '未登记（外部个人登记表单）' },
    { value: 'member_registered', label: '会员已登记' },
    { value: 'external_unverified', label: '外部个人未核验' },
    { value: 'external_verified', label: '外部个人已核验' },
    { value: 'staff', label: '员工账号' },
    { value: 'reagree', label: '新版本需重新同意' },
];
function normalizeScenario(value) {
    const found = exports.SCENARIO_LABELS.find((item) => item.value === value);
    return found ? found.value : exports.DEFAULT_SCENARIO;
}
const ORG_ID = '3f1c9a52-6b7d-4e18-9c0a-2d5e8b7a4c11';
const SITE_ID = 'b7a41d68-2c93-4f05-8e6b-71d0c3a95f24';
const BASE = {
    org_id: ORG_ID,
    site_id: SITE_ID,
    created_at: '2026-09-18T10:12:00+08:00',
    created_by: 'user-0001',
    updated_at: '2026-11-20T09:30:00+08:00',
    deleted_at: null,
};
const RULE_V2026_3 = {
    ...BASE,
    id: '0d5b2f77-8a41-4c6e-b39d-5f1a7c2e8b60',
    version: 'v2026.3',
    status: 'active',
    effective_at: '2026-10-01',
    summary_md: [
        '## 谁能成为转介绍人',
        '会员企业的在职联系人可以一键开通；外部个人需要提交姓名、手机号、验证码与证件号，核验通过后生效；员工账号不能开通转介绍。',
        '',
        '## 归属怎么算',
        '客户归属以**首次有效报备**为准，后提交的报备不改变归属。报备提交后 7 天内需要完成首次跟进，超时视为放弃本次报备。',
        '',
        '## 奖励怎么算',
        '奖励按客户首个年度合同金额乘以对应档位比例计算，金额统一以「分」为单位记录，不做四舍五入以外的取整。',
        '',
        '## 什么时候结算',
        '外部个人在核验通过前，奖励暂不结算；核验通过且客户回款后进入结算流程。',
    ].join('\n'),
    calc_example: {
        contract_amount_cents: 5000000,
        rate_bp: 300,
        reward_cents: 150000,
        note: '示例为虚构数据，仅用于说明计算方式。',
    },
};
const RULE_V2027_1 = {
    ...BASE,
    id: 'c4e81b39-5d27-4a0f-9b6c-8e2f1a7d3c55',
    version: 'v2027.1',
    status: 'scheduled',
    effective_at: '2027-01-01',
    summary_md: [
        '## 本次调整',
        '奖励比例按客户来源区分：会员直推与外部个人推荐分别适用不同档位，档位表随版本一同公布。',
        '',
        '## 生效时间',
        '2027-01-01 起提交的报备按新版本计算；此前已报备的客户仍按报备当时的规则版本计算。',
    ].join('\n'),
    calc_example: {
        contract_amount_cents: 5000000,
        rate_bp: 250,
        reward_cents: 125000,
        note: '示例为虚构数据，仅用于说明计算方式。',
    },
};
const RULE_V2026_1 = {
    ...BASE,
    id: '9a1f4d02-3b6c-4e57-8d21-6c0b9e5a7f38',
    version: 'v2026.1',
    status: 'archived',
    effective_at: '2026-04-01',
    summary_md: [
        '## 历史版本说明',
        '统一比例档位，未区分会员直推与外部个人推荐。',
    ].join('\n'),
    calc_example: {
        contract_amount_cents: 3000000,
        rate_bp: 200,
        reward_cents: 60000,
        note: '示例为虚构数据。',
    },
};
const RULE_V2025_4 = {
    ...BASE,
    id: '5c7d0e93-1a48-4b62-9f3e-2b8d6c4a1e07',
    version: 'v2025.4',
    status: 'archived',
    effective_at: '2025-10-01',
    summary_md: [
        '## 历史版本说明',
        '首版转介绍规则，仅支持会员一键开通，未开放外部个人登记。',
    ].join('\n'),
    calc_example: {
        contract_amount_cents: 3000000,
        rate_bp: 150,
        reward_cents: 45000,
        note: '示例为虚构数据。',
    },
};
function profileOf(overrides) {
    return {
        ...BASE,
        id: 'e2b95c14-7f30-4a86-b1d9-3c4e6a8f2b70',
        account_type: 'member',
        registered: false,
        display_name: '示例会员联系人',
        agreed_rule_version: null,
        agreed_at: null,
        verify_status: 'not_required',
        masked_phone: null,
        masked_id_no: null,
        pending_rule_version: null,
        ...overrides,
    };
}
const PROFILES = {
    unregistered_member: profileOf({}),
    external_form: profileOf({
        id: '7b3f0a62-9d14-4c58-8e27-1a5c9b6d3f84',
        account_type: 'external',
        registered: false,
        display_name: '示例外部个人',
        verify_status: 'unverified',
    }),
    member_registered: profileOf({
        id: 'a1c6e803-4b95-4d72-8f10-7e2d5c9a6b41',
        registered: true,
        agreed_rule_version: 'v2026.3',
        agreed_at: '2026-10-08T14:20:00+08:00',
        verify_status: 'not_required',
    }),
    external_unverified: profileOf({
        id: 'c8d24f61-0a73-4e19-b5c6-9f8a3d7b2e50',
        account_type: 'external',
        registered: true,
        display_name: '示例外部个人',
        agreed_rule_version: 'v2026.3',
        agreed_at: '2026-10-12T11:05:00+08:00',
        verify_status: 'unverified',
        masked_phone: '199****9999',
        masked_id_no: '000***********000X',
    }),
    external_verified: profileOf({
        id: 'd3e71b48-6c02-4a95-8f37-2b1d9c5e4a06',
        account_type: 'external',
        registered: true,
        display_name: '示例外部个人',
        agreed_rule_version: 'v2026.3',
        agreed_at: '2026-09-30T16:40:00+08:00',
        verify_status: 'verified',
        masked_phone: '199****9999',
        masked_id_no: '000***********000X',
    }),
    staff: profileOf({
        id: 'f6a2c05d-8e31-4b74-a9c2-5d0f7b3e6a18',
        account_type: 'staff',
        registered: false,
        display_name: '示例员工账号',
        verify_status: 'not_required',
    }),
    reagree: profileOf({
        id: 'b9e45d17-2c68-4f03-9a71-6e8b4d2c5a39',
        registered: true,
        agreed_rule_version: 'v2026.3',
        agreed_at: '2026-10-05T09:15:00+08:00',
        verify_status: 'not_required',
        pending_rule_version: 'v2027.1',
    }),
};
/** 模拟网络延迟；mock 层不抛异常，统一走 { data, error }。 */
function later(payload, ms = 80) {
    return new Promise((resolve) => {
        setTimeout(() => resolve(payload), ms);
    });
}
function ok(data) {
    return { data, error: null };
}
function fail(error) {
    return { data: null, error };
}
/**
 * 读取当前账号的转介绍档案。
 * 真实对接点：GET /api/mini/referral/profile（S2-IAM 提供账号类型与数据范围）。
 */
function getReferralProfile(scenario) {
    const profile = PROFILES[scenario] || PROFILES[exports.DEFAULT_SCENARIO];
    return later(ok({ ...profile }));
}
/**
 * 读取规则页数据。该接口不接收登录态，也不校验会话——
 * 规则页在未登录状态下必须能打开。
 */
function getRulePage() {
    const data = {
        pinned_notice: exports.PINNED_NOTICE,
        active: { ...RULE_V2026_3 },
        scheduled: [{ ...RULE_V2027_1 }],
        history: [{ ...RULE_V2026_1 }, { ...RULE_V2025_4 }],
        generated_at: '2026-12-09T22:00:00+08:00',
    };
    return later(ok(data));
}
/**
 * 提交外部个人登记。
 * 真实对接点：POST /api/mini/referral/registrations。
 * 返回值只有脱敏字段，明文证件号不落到页面数据里。
 */
function submitExternalRegistration(input, agreedRuleVersion) {
    if (!String(input.name || '').trim()) {
        return later(fail('请填写姓名'));
    }
    if (!(0, referral_logic_1.isPhoneValid)(input.phone)) {
        return later(fail('手机号格式不正确'));
    }
    if (!(0, referral_logic_1.isIdNoValid)(input.id_no)) {
        return later(fail('证件号格式不正确'));
    }
    if (!agreedRuleVersion) {
        return later(fail('请先同意当前规则版本'));
    }
    return later(ok({
        masked_phone: (0, referral_logic_1.maskPhone)(input.phone),
        masked_id_no: (0, referral_logic_1.maskIdNo)(input.id_no),
        agreed_rule_version: agreedRuleVersion,
    }));
}
/**
 * 会员一键开通。
 * 真实对接点：POST /api/mini/referral/activations（会员账号，需带当前规则版本）。
 */
function submitMemberActivation(agreedRuleVersion) {
    if (!agreedRuleVersion) {
        return later(fail('请先同意当前规则版本'));
    }
    return later(ok({
        registered: true,
        agreed_rule_version: agreedRuleVersion,
        agreed_at: '2026-12-09T22:00:00+08:00',
        verify_status: 'not_required',
    }));
}
/** 供规则页展示：把示例里的奖励金额与比例做一次一致性自检（mock 数据自身校验）。 */
function ruleExampleIsConsistent(rule) {
    return (0, referral_logic_1.calcRewardCents)(rule.calc_example.contract_amount_cents, rule.calc_example.rate_bp) === rule.calc_example.reward_cents;
}
exports.RULE_VERSIONS = {
    active: RULE_V2026_3,
    scheduled: RULE_V2027_1,
    history: [RULE_V2026_1, RULE_V2025_4],
};
