"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const referral_1 = require("../../mock/referral");
const referral_logic_1 = require("../../utils/referral-logic");
const CURRENT_RULE_VERSION = referral_1.RULE_VERSIONS.active.version;
const EMPTY_FORM = { name: '', phone: '', sms_code: '', id_no: '' };
const EMPTY_ERRORS = { name: '', phone: '', sms_code: '', id_no: '' };
Page({
    data: {
        loading: true,
        error: '',
        scenario: '',
        viewState: 'unregistered',
        accountType: 'member',
        displayName: '',
        currentRuleVersion: CURRENT_RULE_VERSION,
        agreedRuleVersion: '',
        agreedAtText: '',
        verifyStatusLabel: '',
        verifyHint: '',
        maskedPhone: '',
        maskedIdNo: '',
        pendingRuleVersion: '',
        reAgreeVisible: false,
        reAgreeContent: '',
        agreed: false,
        form: EMPTY_FORM,
        formErrors: EMPTY_ERRORS,
        formValid: false,
        // 初始为 true：未勾选同意时开通按钮不可点。
        activateDisabled: true,
        submitting: false,
        submittedMasked: null,
        entries: referral_logic_1.ENTRY_ITEMS.map((item) => ({ key: item.key, title: item.title, desc: item.desc })),
    },
    onLoad(query) {
        const scenario = (0, referral_1.normalizeScenario)(query ? query.scenario : undefined);
        this.setData({ scenario });
        this.loadProfile();
    },
    loadProfile() {
        this.setData({ loading: true, error: '' });
        (0, referral_1.getReferralProfile)((0, referral_1.normalizeScenario)(this.data.scenario))
            .then((result) => {
            if (result.error || !result.data) {
                this.setData({ loading: false, error: result.error || '加载失败' });
                return;
            }
            this.applyProfile(result.data);
        })
            .catch(() => {
            this.setData({ loading: false, error: '加载失败，请重试' });
        });
    },
    applyProfile(profile) {
        const viewState = (0, referral_logic_1.resolveViewState)(profile);
        const pending = profile.pending_rule_version || '';
        this.setData({
            loading: false,
            error: '',
            viewState,
            accountType: profile.account_type,
            displayName: profile.display_name,
            agreedRuleVersion: profile.agreed_rule_version || '',
            agreedAtText: profile.agreed_at ? profile.agreed_at.slice(0, 10) : '',
            verifyStatusLabel: (0, referral_logic_1.verifyStatusLabel)(profile.verify_status),
            verifyHint: (0, referral_logic_1.verifyHintText)(profile.account_type, profile.verify_status),
            maskedPhone: profile.masked_phone || '',
            maskedIdNo: profile.masked_id_no || '',
            pendingRuleVersion: pending,
            reAgreeVisible: (0, referral_logic_1.needReagree)(profile),
            reAgreeContent: pending
                ? '规则已更新至 ' + pending + '，生效日期 2027-01-01。同意后按新版本执行，此前已报备的客户仍按原版本计算。'
                : '',
            activateDisabled: (0, referral_logic_1.activateDisabled)({
                accountType: profile.account_type,
                agreed: this.data.agreed,
                formValid: this.data.formValid,
            }),
        });
    },
    refreshGate(agreed, formValid) {
        this.setData({
            activateDisabled: (0, referral_logic_1.activateDisabled)({
                accountType: this.data.accountType,
                agreed,
                formValid,
            }),
        });
    },
    onAgreeChange(e) {
        const checked = Boolean(e.detail && e.detail.checked);
        this.setData({ agreed: checked });
        this.refreshGate(checked, this.data.formValid);
    },
    onFieldInput(e) {
        const field = (e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.field) || '';
        if (!field) {
            return;
        }
        const value = e.detail && typeof e.detail.value === 'string' ? e.detail.value : '';
        const form = Object.assign({}, this.data.form, { [field]: value });
        const result = (0, referral_logic_1.validateExternalForm)(form);
        this.setData({ form, formErrors: result.errors, formValid: result.valid });
        this.refreshGate(this.data.agreed, result.valid);
    },
    onSendCode() {
        wx.showToast({ title: '演示环境不发送短信', icon: 'none' });
    },
    async onSubmit() {
        if (this.data.activateDisabled || this.data.submitting) {
            return;
        }
        this.setData({ submitting: true });
        if (this.data.accountType === 'member') {
            const result = await (0, referral_1.submitMemberActivation)(CURRENT_RULE_VERSION);
            this.setData({ submitting: false });
            if (result.error || !result.data) {
                wx.showToast({ title: result.error || '开通失败', icon: 'none' });
                return;
            }
            this.setData({
                viewState: 'registered',
                agreedRuleVersion: result.data.agreed_rule_version,
                agreedAtText: result.data.agreed_at.slice(0, 10),
                verifyStatusLabel: (0, referral_logic_1.verifyStatusLabel)(result.data.verify_status),
                verifyHint: '',
            });
            wx.showToast({ title: '已开通', icon: 'success' });
            return;
        }
        const input = {
            name: this.data.form.name,
            phone: this.data.form.phone,
            sms_code: this.data.form.sms_code,
            id_no: this.data.form.id_no,
        };
        const result = await (0, referral_1.submitExternalRegistration)(input, CURRENT_RULE_VERSION);
        this.setData({ submitting: false });
        if (result.error || !result.data) {
            wx.showToast({ title: result.error || '提交失败', icon: 'none' });
            return;
        }
        this.setData({
            viewState: 'registered',
            agreedRuleVersion: result.data.agreed_rule_version,
            agreedAtText: '2026-12-09',
            verifyStatusLabel: (0, referral_logic_1.verifyStatusLabel)('unverified'),
            verifyHint: (0, referral_logic_1.verifyHintText)('external', 'unverified'),
            maskedPhone: result.data.masked_phone,
            maskedIdNo: result.data.masked_id_no,
            submittedMasked: {
                masked_id_no: result.data.masked_id_no,
                masked_phone: result.data.masked_phone,
            },
        });
        wx.showToast({ title: '登记已提交', icon: 'success' });
    },
    onOpenRules() {
        wx.navigateTo({ url: '/pages/referral/rules' });
    },
    onEntryTap(e) {
        const key = (e.currentTarget && e.currentTarget.dataset && e.currentTarget.dataset.key) || '';
        const found = this.data.entries.filter((item) => item.key === key)[0];
        wx.showToast({
            title: found ? '「' + found.title + '」由后续工单实现' : '功能暂未开放',
            icon: 'none',
        });
    },
    onReAgreeConfirm() {
        this.setData({
            agreed: true,
            agreedRuleVersion: this.data.pendingRuleVersion,
            agreedAtText: '2026-12-09',
            pendingRuleVersion: '',
            reAgreeVisible: false,
        });
        this.refreshGate(true, this.data.formValid);
        wx.showToast({ title: '已同意新版本', icon: 'success' });
    },
    onReAgreeCancel() {
        this.setData({ reAgreeVisible: false });
    },
    onReAgreeOpen() {
        this.setData({ reAgreeVisible: true });
    },
    onRetry() {
        this.loadProfile();
    },
});
