import {
  getReferralProfile,
  normalizeScenario,
  RULE_VERSIONS,
  submitExternalRegistration,
  submitMemberActivation,
} from '../../mock/referral';
import { AccountType, ExternalRegisterInput, ReferralProfile } from '../../types/models';
import {
  ENTRY_ITEMS,
  activateDisabled,
  needReagree,
  resolveViewState,
  validateExternalForm,
  verifyHintText,
  verifyStatusLabel,
} from '../../utils/referral-logic';

const CURRENT_RULE_VERSION = RULE_VERSIONS.active.version;

interface FormState {
  name: string;
  phone: string;
  sms_code: string;
  id_no: string;
}

interface FormErrors {
  name: string;
  phone: string;
  sms_code: string;
  id_no: string;
}

interface MaskedResult {
  masked_id_no: string;
  masked_phone: string;
}

interface IndexData {
  loading: boolean;
  error: string;
  scenario: string;
  viewState: 'unregistered' | 'registered' | 'staff';
  accountType: AccountType;
  displayName: string;
  currentRuleVersion: string;
  agreedRuleVersion: string;
  agreedAtText: string;
  verifyStatusLabel: string;
  verifyHint: string;
  maskedPhone: string;
  maskedIdNo: string;
  pendingRuleVersion: string;
  reAgreeVisible: boolean;
  reAgreeContent: string;
  agreed: boolean;
  form: FormState;
  formErrors: FormErrors;
  formValid: boolean;
  activateDisabled: boolean;
  submitting: boolean;
  submittedMasked: MaskedResult | null;
  entries: Array<{ key: string; title: string; desc: string }>;
}

interface EventLike {
  detail?: { value?: string; checked?: boolean };
  currentTarget?: { dataset?: { field?: string; key?: string } };
}

interface IndexMethods {
  onLoad(query: Record<string, string | undefined>): void;
  loadProfile(): void;
  applyProfile(profile: ReferralProfile): void;
  refreshGate(agreed: boolean, formValid: boolean): void;
  onAgreeChange(e: EventLike): void;
  onFieldInput(e: EventLike): void;
  onSendCode(): void;
  onSubmit(): Promise<void>;
  onOpenRules(): void;
  onEntryTap(e: EventLike): void;
  onReAgreeConfirm(): void;
  onReAgreeCancel(): void;
  onReAgreeOpen(): void;
  onRetry(): void;
}

const EMPTY_FORM: FormState = { name: '', phone: '', sms_code: '', id_no: '' };
const EMPTY_ERRORS: FormErrors = { name: '', phone: '', sms_code: '', id_no: '' };

Page<IndexData, IndexMethods>({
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
    entries: ENTRY_ITEMS.map((item) => ({ key: item.key, title: item.title, desc: item.desc })),
  },

  onLoad(query) {
    const scenario = normalizeScenario(query ? query.scenario : undefined);
    this.setData({ scenario });
    this.loadProfile();
  },

  loadProfile() {
    this.setData({ loading: true, error: '' });
    getReferralProfile(normalizeScenario(this.data.scenario))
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
    const viewState = resolveViewState(profile);
    const pending = profile.pending_rule_version || '';
    this.setData({
      loading: false,
      error: '',
      viewState,
      accountType: profile.account_type,
      displayName: profile.display_name,
      agreedRuleVersion: profile.agreed_rule_version || '',
      agreedAtText: profile.agreed_at ? profile.agreed_at.slice(0, 10) : '',
      verifyStatusLabel: verifyStatusLabel(profile.verify_status),
      verifyHint: verifyHintText(profile.account_type, profile.verify_status),
      maskedPhone: profile.masked_phone || '',
      maskedIdNo: profile.masked_id_no || '',
      pendingRuleVersion: pending,
      reAgreeVisible: needReagree(profile),
      reAgreeContent: pending
        ? '规则已更新至 ' + pending + '，生效日期 2027-01-01。同意后按新版本执行，此前已报备的客户仍按原版本计算。'
        : '',
      activateDisabled: activateDisabled({
        accountType: profile.account_type,
        agreed: this.data.agreed,
        formValid: this.data.formValid,
      }),
    });
  },

  refreshGate(agreed, formValid) {
    this.setData({
      activateDisabled: activateDisabled({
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
    const form = Object.assign({}, this.data.form, { [field]: value }) as FormState;
    const result = validateExternalForm(form);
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
      const result = await submitMemberActivation(CURRENT_RULE_VERSION);
      this.setData({ submitting: false });
      if (result.error || !result.data) {
        wx.showToast({ title: result.error || '开通失败', icon: 'none' });
        return;
      }
      this.setData({
        viewState: 'registered',
        agreedRuleVersion: result.data.agreed_rule_version,
        agreedAtText: result.data.agreed_at.slice(0, 10),
        verifyStatusLabel: verifyStatusLabel(result.data.verify_status),
        verifyHint: '',
      });
      wx.showToast({ title: '已开通', icon: 'success' });
      return;
    }

    const input: ExternalRegisterInput = {
      name: this.data.form.name,
      phone: this.data.form.phone,
      sms_code: this.data.form.sms_code,
      id_no: this.data.form.id_no,
    };
    const result = await submitExternalRegistration(input, CURRENT_RULE_VERSION);
    this.setData({ submitting: false });
    if (result.error || !result.data) {
      wx.showToast({ title: result.error || '提交失败', icon: 'none' });
      return;
    }
    this.setData({
      viewState: 'registered',
      agreedRuleVersion: result.data.agreed_rule_version,
      agreedAtText: '2026-12-09',
      verifyStatusLabel: verifyStatusLabel('unverified'),
      verifyHint: verifyHintText('external', 'unverified'),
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
