"use strict";
/**
 * 奖励规则公开页 pages/referral/rules。
 *
 * 硬性要求：无需登录即可访问。因此本页不读取 app.globalData.session，
 * 也不调用任何需要登录态的接口；getRulePage() 同样不接收会话参数。
 */
Object.defineProperty(exports, "__esModule", { value: true });
const referral_1 = require("../../mock/referral");
const referral_logic_1 = require("../../utils/referral-logic");
const markdown_1 = require("../../utils/markdown");
function toRow(rule) {
    return { version: rule.version, effectiveAt: rule.effective_at };
}
Page({
    data: {
        loading: true,
        error: '',
        pinnedNotice: '',
        activeVersion: '',
        activeEffectiveAt: '',
        activeNodes: [],
        calcLines: [],
        calcFormula: '',
        calcNote: '',
        scheduled: [],
        history: [],
    },
    onLoad() {
        this.loadRules();
    },
    loadRules() {
        this.setData({ loading: true, error: '' });
        (0, referral_1.getRulePage)()
            .then((result) => {
            if (result.error || !result.data) {
                this.setData({ loading: false, error: result.error || '加载失败' });
                return;
            }
            const page = result.data;
            const example = page.active.calc_example;
            this.setData({
                loading: false,
                error: '',
                pinnedNotice: page.pinned_notice,
                activeVersion: page.active.version,
                activeEffectiveAt: page.active.effective_at,
                activeNodes: (0, markdown_1.markdownToNodes)(page.active.summary_md),
                calcLines: (0, referral_logic_1.buildCalcLines)(example),
                calcFormula: (0, referral_logic_1.formatCents)(example.contract_amount_cents) +
                    ' × ' +
                    (0, referral_logic_1.formatRate)(example.rate_bp) +
                    ' = ' +
                    (0, referral_logic_1.formatCents)(example.reward_cents),
                calcNote: example.note,
                scheduled: page.scheduled.map(toRow),
                history: page.history.map(toRow),
            });
        })
            .catch(() => {
            this.setData({ loading: false, error: '加载失败，请重试' });
        });
    },
    onRetry() {
        this.loadRules();
    },
});
