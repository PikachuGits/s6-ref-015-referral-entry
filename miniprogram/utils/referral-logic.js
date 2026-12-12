"use strict";
/**
 * 转介绍入口的纯逻辑（无 wx API、无副作用），页面与测试共用。
 * 这样「未勾选同意时开通按钮不可点」既能在页面渲染上生效，也能被单元测试直接断言。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ENTRY_ITEMS = void 0;
exports.canActivate = canActivate;
exports.activateDisabled = activateDisabled;
exports.resolveViewState = resolveViewState;
exports.needReagree = needReagree;
exports.verifyHintText = verifyHintText;
exports.verifyStatusLabel = verifyStatusLabel;
exports.maskIdNo = maskIdNo;
exports.maskPhone = maskPhone;
exports.isPhoneValid = isPhoneValid;
exports.isSmsCodeValid = isSmsCodeValid;
exports.isIdNoValid = isIdNoValid;
exports.validateExternalForm = validateExternalForm;
exports.externalRegisteredPatch = externalRegisteredPatch;
exports.calcRewardCents = calcRewardCents;
exports.formatCents = formatCents;
exports.formatRate = formatRate;
exports.buildCalcLines = buildCalcLines;
/**
 * 是否可以开通/提交登记。
 * 员工账号永远不可开通；其余账号必须先勾选同意当前规则版本。
 */
function canActivate(input) {
    if (input.accountType === 'staff') {
        return false;
    }
    if (!input.agreed) {
        return false;
    }
    if (input.accountType === 'external') {
        return Boolean(input.formValid);
    }
    return true;
}
/** 开通按钮的禁用态，直接绑定到 t-button 的 disabled 属性。 */
function activateDisabled(input) {
    return !canActivate(input);
}
/** 入口页三分支：员工拦截 / 已登记 / 未登记。 */
function resolveViewState(profile) {
    if (profile.account_type === 'staff') {
        return 'staff';
    }
    return profile.registered ? 'registered' : 'unregistered';
}
/** 已有新版本且与已同意版本不一致时，需要弹出重新同意弹窗。 */
function needReagree(profile) {
    const pending = profile.pending_rule_version;
    if (!pending) {
        return false;
    }
    return profile.registered && pending !== profile.agreed_rule_version;
}
/** 外部个人未核验时的提示；其余情况不提示。 */
function verifyHintText(accountType, status) {
    if (accountType === 'external' && status === 'unverified') {
        return '核验通过前奖励暂不结算';
    }
    return '';
}
function verifyStatusLabel(status) {
    switch (status) {
        case 'not_required':
            return '无需核验';
        case 'unverified':
            return '未核验';
        case 'pending':
            return '核验中';
        case 'verified':
            return '已核验';
        default:
            return '未核验';
    }
}
/** 证件号脱敏：保留前 3 位与后 4 位。提交后只回传这个值。 */
function maskIdNo(idNo) {
    const value = String(idNo || '').trim();
    if (value.length <= 7) {
        return value ? '*'.repeat(value.length) : '';
    }
    return value.slice(0, 3) + '*'.repeat(value.length - 7) + value.slice(-4);
}
/** 手机号脱敏：保留前 3 位与后 4 位。 */
function maskPhone(phone) {
    const value = String(phone || '').trim();
    if (value.length <= 7) {
        return value ? '*'.repeat(value.length) : '';
    }
    return value.slice(0, 3) + '****' + value.slice(-4);
}
function isPhoneValid(phone) {
    return /^1[3-9]\d{9}$/.test(String(phone || '').trim());
}
function isSmsCodeValid(code) {
    return /^\d{6}$/.test(String(code || '').trim());
}
/** 18 位证件号：17 位数字 + 数字或 X。校验位是否正确由核验环节负责，前端只做格式校验。 */
function isIdNoValid(idNo) {
    return /^\d{17}[\dXx]$/.test(String(idNo || '').trim());
}
function validateExternalForm(form) {
    const errors = { name: '', phone: '', sms_code: '', id_no: '' };
    if (!String(form.name || '').trim()) {
        errors.name = '请填写姓名';
    }
    if (!isPhoneValid(form.phone)) {
        errors.phone = '请填写 11 位手机号';
    }
    if (!isSmsCodeValid(form.sms_code)) {
        errors.sms_code = '请填写 6 位验证码';
    }
    if (!isIdNoValid(form.id_no)) {
        errors.id_no = '请填写 18 位证件号';
    }
    const valid = !errors.name && !errors.phone && !errors.sms_code && !errors.id_no;
    return { valid, errors };
}
/**
 * 外部个人登记成功后写入页面的那部分数据。
 * 只带脱敏值；表单和错误提示一并清空，用户填写的明文证件号、手机号、验证码不再留在页面数据里。
 */
function externalRegisteredPatch(result) {
    const maskedIdNo = result.masked_id_no || '';
    const maskedPhone = result.masked_phone || '';
    return {
        maskedPhone,
        maskedIdNo,
        submittedMasked: { masked_id_no: maskedIdNo, masked_phone: maskedPhone },
        form: { name: '', phone: '', sms_code: '', id_no: '' },
        formErrors: { name: '', phone: '', sms_code: '', id_no: '' },
        formValid: false,
    };
}
/** 奖励金额（分）= 合同金额（分）× 万分比 / 10000，四舍五入到整数分。 */
function calcRewardCents(contractAmountCents, rateBp) {
    const amount = Math.trunc(contractAmountCents);
    const rate = Math.trunc(rateBp);
    if (!Number.isFinite(amount) || !Number.isFinite(rate) || amount <= 0 || rate <= 0) {
        return 0;
    }
    return Math.round((amount * rate) / 10000);
}
/** 分 -> ¥1,234.56，纯整数运算，不经过浮点。 */
function formatCents(cents) {
    const value = Math.trunc(Number(cents) || 0);
    const sign = value < 0 ? '-' : '';
    const abs = Math.abs(value);
    const yuan = Math.floor(abs / 100);
    const fen = abs % 100;
    const grouped = String(yuan).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return sign + '¥' + grouped + '.' + String(fen).padStart(2, '0');
}
/** 万分比 -> 3% / 2.5%，最多两位小数。 */
function formatRate(rateBp) {
    const bp = Math.trunc(Number(rateBp) || 0);
    const percent = bp / 100;
    const text = Number.isInteger(percent) ? String(percent) : String(Number(percent.toFixed(2)));
    return text + '%';
}
/** 计算示例的展示行；金额与比例都从整数还原，避免出现浮点尾数。 */
function buildCalcLines(example) {
    return [
        {
            label: '示例合同金额',
            value: formatCents(example.contract_amount_cents) + '（' + example.contract_amount_cents + ' 分）',
        },
        {
            label: '奖励比例',
            value: formatRate(example.rate_bp),
        },
        {
            label: '示例奖励金额',
            value: formatCents(example.reward_cents) + '（' + example.reward_cents + ' 分）',
        },
    ];
}
/** 已登记页的三个入口。本单只做入口占位，子页面由后续工单实现。 */
exports.ENTRY_ITEMS = [
    { key: 'report', title: '去报备', desc: '报备新客户，归属以首次报备为准' },
    { key: 'my-reports', title: '我的报备', desc: '查看已提交报备的处理进度' },
    { key: 'my-rewards', title: '我的奖励', desc: '查看奖励明细与结算状态' },
];
