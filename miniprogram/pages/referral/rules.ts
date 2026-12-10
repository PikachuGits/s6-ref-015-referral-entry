/**
 * 奖励规则公开页 pages/referral/rules。
 *
 * 硬性要求：无需登录即可访问。因此本页不读取 app.globalData.session，
 * 也不调用任何需要登录态的接口；getRulePage() 同样不接收会话参数。
 */

import { getRulePage } from '../../mock/referral';
import { CalcLine, buildCalcLines, formatCents, formatRate } from '../../utils/referral-logic';
import { RichTextNode, markdownToNodes } from '../../utils/markdown';
import { RuleVersion } from '../../types/models';

interface VersionRow {
  version: string;
  effectiveAt: string;
}

interface RulesData {
  loading: boolean;
  error: string;
  pinnedNotice: string;
  activeVersion: string;
  activeEffectiveAt: string;
  activeNodes: RichTextNode[];
  calcLines: CalcLine[];
  calcFormula: string;
  calcNote: string;
  scheduled: VersionRow[];
  history: VersionRow[];
}

interface RulesMethods {
  onLoad(): void;
  loadRules(): void;
  onRetry(): void;
}

function toRow(rule: RuleVersion): VersionRow {
  return { version: rule.version, effectiveAt: rule.effective_at };
}

Page<RulesData, RulesMethods>({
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
    getRulePage()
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
          activeNodes: markdownToNodes(page.active.summary_md),
          calcLines: buildCalcLines(example),
          calcFormula:
            formatCents(example.contract_amount_cents) +
            ' × ' +
            formatRate(example.rate_bp) +
            ' = ' +
            formatCents(example.reward_cents),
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
