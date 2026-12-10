/**
 * 单元测试（node:test）。覆盖 AC2 的核心判据：未勾选同意规则时开通按钮不可点。
 * 运行：npm run build && npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
  activateDisabled,
  buildCalcLines,
  calcRewardCents,
  canActivate,
  formatCents,
  formatRate,
  isIdNoValid,
  isPhoneValid,
  isSmsCodeValid,
  maskIdNo,
  maskPhone,
  needReagree,
  resolveViewState,
  validateExternalForm,
  verifyHintText,
  verifyStatusLabel,
  ENTRY_ITEMS,
} from '../miniprogram/utils/referral-logic';
import { markdownToNodes } from '../miniprogram/utils/markdown';
import { PINNED_NOTICE, RULE_VERSIONS, ruleExampleIsConsistent } from '../miniprogram/mock/referral';
import { ReferralProfile } from '../miniprogram/types/models';

function profileOf(overrides: Partial<ReferralProfile>): ReferralProfile {
  return {
    id: '00000000-0000-4000-8000-000000000000',
    org_id: '00000000-0000-4000-8000-000000000001',
    site_id: '00000000-0000-4000-8000-000000000002',
    created_at: '2026-09-01T00:00:00+08:00',
    created_by: 'user-test',
    updated_at: '2026-09-01T00:00:00+08:00',
    deleted_at: null,
    account_type: 'member',
    registered: false,
    display_name: '示例',
    agreed_rule_version: null,
    agreed_at: null,
    verify_status: 'not_required',
    masked_phone: null,
    masked_id_no: null,
    pending_rule_version: null,
    ...overrides,
  };
}

test('AC2 会员未勾选同意时，开通按钮不可点', () => {
  assert.equal(canActivate({ accountType: 'member', agreed: false }), false);
  assert.equal(activateDisabled({ accountType: 'member', agreed: false }), true);
});

test('AC2 会员勾选同意后，开通按钮可点', () => {
  assert.equal(canActivate({ accountType: 'member', agreed: true }), true);
  assert.equal(activateDisabled({ accountType: 'member', agreed: true }), false);
});

test('AC2 外部个人需同时满足勾选同意与表单校验通过', () => {
  assert.equal(activateDisabled({ accountType: 'external', agreed: false, formValid: true }), true);
  assert.equal(activateDisabled({ accountType: 'external', agreed: true, formValid: false }), true);
  assert.equal(activateDisabled({ accountType: 'external', agreed: true, formValid: true }), false);
});

test('员工账号任何情况下都不能开通', () => {
  assert.equal(canActivate({ accountType: 'staff', agreed: true, formValid: true }), false);
});

test('证件号输入后只保留前 3 后 4，其余为星号', () => {
  assert.equal(maskIdNo('00000000000000000X'), '000***********000X');
  assert.equal(maskIdNo('00000000000000000X').length, 18);
  assert.equal(maskIdNo(''), '');
});

test('手机号脱敏保留前 3 后 4', () => {
  assert.equal(maskPhone('19999999999'), '199****9999');
  assert.equal(maskPhone('123'), '***');
});

test('格式校验：手机号 / 验证码 / 证件号', () => {
  assert.equal(isPhoneValid('19999999999'), true);
  assert.equal(isPhoneValid('10000000000'), false);
  assert.equal(isPhoneValid('1999999999'), false);
  assert.equal(isSmsCodeValid('123456'), true);
  assert.equal(isSmsCodeValid('12345'), false);
  assert.equal(isIdNoValid('00000000000000000X'), true);
  assert.equal(isIdNoValid('0000000000000000'), false);
  assert.equal(isIdNoValid('31010119900101999'), false);
});

test('外部个人表单校验返回逐字段错误', () => {
  const empty = validateExternalForm({ name: '', phone: '', sms_code: '', id_no: '' });
  assert.equal(empty.valid, false);
  assert.equal(empty.errors.name, '请填写姓名');
  assert.equal(empty.errors.phone, '请填写 11 位手机号');
  assert.equal(empty.errors.sms_code, '请填写 6 位验证码');
  assert.equal(empty.errors.id_no, '请填写 18 位证件号');

  const good = validateExternalForm({
    name: '示例姓名',
    phone: '19999999999',
    sms_code: '123456',
    id_no: '00000000000000000X',
  });
  assert.equal(good.valid, true);
});

test('奖励金额用整数分计算，不产生浮点尾数', () => {
  assert.equal(calcRewardCents(5000000, 300), 150000);
  assert.equal(calcRewardCents(3333333, 250), 83333);
  assert.equal(calcRewardCents(0, 300), 0);
  assert.equal(calcRewardCents(5000000, 0), 0);
  assert.ok(Number.isInteger(calcRewardCents(1999999, 175)));
});

test('金额与比例格式化', () => {
  assert.equal(formatCents(150000), '¥1,500.00');
  assert.equal(formatCents(5), '¥0.05');
  assert.equal(formatCents(123456789), '¥1,234,567.89');
  assert.equal(formatRate(300), '3%');
  assert.equal(formatRate(250), '2.5%');
});

test('计算示例三行都来自整数分', () => {
  const lines = buildCalcLines({ contract_amount_cents: 5000000, rate_bp: 300, reward_cents: 150000, note: '示例' });
  assert.equal(lines.length, 3);
  assert.equal(lines[0].value, '¥50,000.00（5000000 分）');
  assert.equal(lines[1].value, '3%');
  assert.equal(lines[2].value, '¥1,500.00（150000 分）');
});

test('mock 规则示例自身一致', () => {
  assert.equal(ruleExampleIsConsistent(RULE_VERSIONS.active), true);
  assert.equal(ruleExampleIsConsistent(RULE_VERSIONS.scheduled), true);
  RULE_VERSIONS.history.forEach((rule) => {
    assert.equal(ruleExampleIsConsistent(rule), true);
  });
});

test('顶部固定文案为「归属以首次报备为准」', () => {
  assert.equal(PINNED_NOTICE, '归属以首次报备为准');
});

test('新版本待同意时判定需要重新同意', () => {
  assert.equal(needReagree(profileOf({ registered: true, agreed_rule_version: 'v2026.3', pending_rule_version: 'v2027.1' })), true);
  assert.equal(needReagree(profileOf({ registered: true, agreed_rule_version: 'v2026.3', pending_rule_version: null })), false);
  assert.equal(needReagree(profileOf({ registered: true, agreed_rule_version: 'v2027.1', pending_rule_version: 'v2027.1' })), false);
  assert.equal(needReagree(profileOf({ registered: false, pending_rule_version: 'v2027.1' })), false);
});

test('外部个人未核验时提示核验通过前不结算', () => {
  assert.equal(verifyHintText('external', 'unverified'), '核验通过前奖励暂不结算');
  assert.equal(verifyHintText('external', 'verified'), '');
  assert.equal(verifyHintText('member', 'unverified'), '');
});

test('核验状态文案', () => {
  assert.equal(verifyStatusLabel('not_required'), '无需核验');
  assert.equal(verifyStatusLabel('unverified'), '未核验');
  assert.equal(verifyStatusLabel('pending'), '核验中');
  assert.equal(verifyStatusLabel('verified'), '已核验');
});

test('三分支视图：员工 / 已登记 / 未登记', () => {
  assert.equal(resolveViewState(profileOf({ account_type: 'staff' })), 'staff');
  assert.equal(resolveViewState(profileOf({ registered: true })), 'registered');
  assert.equal(resolveViewState(profileOf({ registered: false })), 'unregistered');
});

test('三个入口齐全且顺序固定', () => {
  assert.deepEqual(
    ENTRY_ITEMS.map((item) => item.title),
    ['去报备', '我的报备', '我的奖励'],
  );
});

test('summary_md 渲染为结构节点，粗体转 strong', () => {
  const nodes = markdownToNodes('## 标题\n\n正文**重点**收尾\n\n- 列表项');
  assert.equal(nodes.length, 3);
  assert.equal(nodes[0].name, 'h3');
  assert.equal(nodes[1].name, 'p');
  const strong = (nodes[1].children || []).filter((node) => (node as { name?: string }).name === 'strong');
  assert.equal(strong.length, 1);
  assert.equal(nodes[2].name, 'div');
});

test('markdown 渲染只产生结构节点，不产生脚本或外链元素', () => {
  const nodes = markdownToNodes('<script>alert(1)</script>\n\n[链接](http://example.invalid)');
  const allowed = ['h2', 'h3', 'h4', 'p', 'div', 'blockquote', 'strong'];
  assert.equal(nodes.every((node) => allowed.includes(node.name)), true);
  // 危险内容只能作为 text 节点承载，不会变成元素标签或属性
  const first = nodes[0];
  assert.equal(first.name, 'p');
  const children = first.children || [];
  const child = children[0] as { type?: string };
  assert.equal(child.type, 'text');
  const attrs = nodes.map((node) => node.attrs || {});
  attrs.forEach((attr) => {
    assert.equal(Object.keys(attr).includes('src'), false);
    assert.equal(Object.keys(attr).includes('href'), false);
    assert.equal(Object.keys(attr).some((key) => key.indexOf('on') === 0), false);
  });
});
