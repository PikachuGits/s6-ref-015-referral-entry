/**
 * 微信开发者工具自动化取证（miniprogram-automator）。
 *
 * 前置：
 *   1) 微信开发者工具已安装（本机 /Applications/wechatwebdevtools.app）
 *   2) 开启自动化端口并打开本工程：
 *      /Applications/wechatwebdevtools.app/Contents/MacOS/cli auto \
 *        --project <repo> --auto-port 9420 --trust-project
 * 运行：
 *   WS_ENDPOINT=ws://127.0.0.1:9420 npm run e2e
 *
 * 产出：evidence/*.png 与 evidence/automation-log.txt
 * 断言失败即非零退出，不会生成「看起来通过」的日志。
 */
import automator = require('miniprogram-automator');
import * as fs from 'node:fs';
import * as path from 'node:path';

const WS = process.env.WS_ENDPOINT || 'ws://127.0.0.1:9420';
const ROOT = path.join(__dirname, '..');
const EVIDENCE = path.join(ROOT, 'evidence');
const LOG: string[] = [];

type MiniProgram = Awaited<ReturnType<typeof automator.connect>>;

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

function record(line: string): void {
  const text = `[${new Date().toISOString()}] ${line}`;
  LOG.push(text);
  console.log(text);
}

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`ASSERT FAILED: ${message}`);
  }
  record(`PASS ${message}`);
}

function readSource(relative: string): string {
  return fs.readFileSync(path.join(ROOT, relative), 'utf8');
}

interface PageData {
  viewState: string;
  accountType: string;
  agreedRuleVersion: string;
  verifyHint: string;
  maskedIdNo: string;
  pendingRuleVersion: string;
  reAgreeVisible: boolean;
  activateDisabled: boolean;
  agreed: boolean;
  entries: Array<{ title: string }>;
  submittedMasked: { masked_id_no: string; masked_phone: string } | null;
  pinnedNotice: string;
  activeVersion: string;
  calcFormula: string;
  scheduled: Array<{ version: string; effectiveAt: string }>;
  history: Array<{ version: string }>;
}

async function open(mp: MiniProgram, url: string): Promise<void> {
  await mp.evaluate((target: string) => {
    wx.reLaunch({ url: target });
  }, url);
  await sleep(900);
}

async function readData(mp: MiniProgram): Promise<PageData> {
  return mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1] as unknown as { data: PageData };
    const data = page.data;
    return {
      viewState: data.viewState,
      accountType: data.accountType,
      agreedRuleVersion: data.agreedRuleVersion,
      verifyHint: data.verifyHint,
      maskedIdNo: data.maskedIdNo,
      pendingRuleVersion: data.pendingRuleVersion,
      reAgreeVisible: data.reAgreeVisible,
      activateDisabled: data.activateDisabled,
      agreed: data.agreed,
      entries: data.entries,
      submittedMasked: data.submittedMasked,
      pinnedNotice: data.pinnedNotice,
      activeVersion: data.activeVersion,
      calcFormula: data.calcFormula,
      scheduled: data.scheduled,
      history: data.history,
    };
  }) as Promise<PageData>;
}

async function shot(mp: MiniProgram, name: string): Promise<void> {
  await mp.screenshot({ path: path.join(EVIDENCE, name) });
  record(`screenshot ${name}`);
}

async function scrollTop(mp: MiniProgram): Promise<void> {
  await mp.evaluate(() => {
    wx.pageScrollTo({ scrollTop: 0, duration: 0 });
  });
  await sleep(300);
}

/** 只看页面数据不够：这里量提示条在屏幕上的实际高度。
 *  组件宿主节点量出来是 0×0，所以要量组件内部真正显示出来的那一层。 */
async function noticeBarHeight(mp: MiniProgram): Promise<number> {
  const page = await mp.currentPage();
  if (!page) {
    return 0;
  }
  const host = await page.$('.verify-notice');
  if (!host) {
    return 0;
  }
  const inner = await host.$('.t-notice-bar');
  if (!inner) {
    return 0;
  }
  return (await inner.size() as unknown as { height: number }).height;
}

(async () => {
  fs.mkdirSync(EVIDENCE, { recursive: true });
  const mp = await automator.connect({ wsEndpoint: WS });
  record(`connected ${WS}`);

  // ---- 1) 未登记（会员一键开通，未勾选同意 → 按钮不可点）----
  await open(mp, '/pages/referral/index?scenario=unregistered_member');
  let data = await readData(mp);
  assert(data.viewState === 'unregistered', '未登记分支：viewState=unregistered');
  assert(data.accountType === 'member', '未登记场景为会员账号');
  assert(data.agreed === false, '初始未勾选同意');
  assert(data.activateDisabled === true, '未勾选同意时开通按钮 disabled=true（AC2 运行期）');

  const indexWxml = readSource('miniprogram/pages/referral/index.wxml');
  assert(indexWxml.indexOf('disabled="{{activateDisabled}}"') > -1, '开通按钮 disabled 绑定到同意闸门');

  await scrollTop(mp);
  await shot(mp, '01-unregistered.png');

  // 行为层：未勾选同意时点开通不产生任何效果
  await mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1] as unknown as { onSubmit(): void };
    page.onSubmit();
  });
  await sleep(700);
  let afterDisabledTap = await readData(mp);
  assert(afterDisabledTap.viewState === 'unregistered', '未勾选同意时点击开通无效果（AC2 行为层）');

  // 勾选后按钮变为可点（反向验证，防止「永远是 disabled」的假通过）
  await mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1] as unknown as { onAgreeChange(e: { detail: { checked: boolean } }): void };
    page.onAgreeChange({ detail: { checked: true } });
  });
  await sleep(400);
  afterDisabledTap = await readData(mp);
  assert(afterDisabledTap.agreed === true && afterDisabledTap.activateDisabled === false, '勾选同意后按钮变为可点');

  // ---- 2) 会员已登记 ----
  await open(mp, '/pages/referral/index?scenario=member_registered');
  data = await readData(mp);
  assert(data.viewState === 'registered', '会员已登记分支：viewState=registered');
  assert(data.agreedRuleVersion === 'v2026.3', '显示已同意的规则版本 v2026.3');
  assert(data.entries.length === 3, '三个入口齐全');
  assert(
    data.entries.map((item) => item.title).join('|') === '去报备|我的报备|我的奖励',
    '入口为「去报备」「我的报备」「我的奖励」',
  );
  assert((await noticeBarHeight(mp)) === 0, '会员无需核验，页面上不显示未核验提示条');
  await scrollTop(mp);
  await shot(mp, '02-member-registered.png');

  // ---- 3) 外部个人未核验 ----
  await open(mp, '/pages/referral/index?scenario=external_unverified');
  data = await readData(mp);
  assert(data.viewState === 'registered', '外部未核验仍属已登记分支');
  assert(data.accountType === 'external', '账号类型为外部个人');
  assert(data.verifyHint === '核验通过前奖励暂不结算', '显示「核验通过前奖励暂不结算」');
  assert((await noticeBarHeight(mp)) > 0, '「核验通过前奖励暂不结算」提示条确实渲染在页面上');
  assert(data.maskedIdNo === '000***********000X', '证件号只展示脱敏值');
  await scrollTop(mp);
  await shot(mp, '03-external-unverified.png');

  // ---- 4) 员工账号 ----
  await open(mp, '/pages/referral/index?scenario=staff');
  data = await readData(mp);
  assert(data.viewState === 'staff', '员工账号分支：viewState=staff');
  assert(data.accountType === 'staff', '账号类型为员工');
  const staffWxml = readSource('miniprogram/pages/referral/index.wxml');
  assert(staffWxml.indexOf('员工账号不能开通转介绍') > -1, '页面包含「员工账号不能开通转介绍」文案');
  await scrollTop(mp);
  await shot(mp, '04-staff.png');

  // ---- 5) 规则页（未登录可访问 + 顶部固定文案）----
  await mp.evaluate(() => {
    // 清空本地会话痕迹，确认规则页不依赖登录态
    wx.removeStorageSync('session');
    wx.removeStorageSync('token');
  });
  await open(mp, '/pages/referral/rules');
  data = await readData(mp);
  assert(data.pinnedNotice === '归属以首次报备为准', '规则页固定文案为「归属以首次报备为准」（AC3）');
  assert(data.activeVersion === 'v2026.3', '展示当前生效版本 v2026.3');
  assert(data.scheduled.length === 1 && data.scheduled[0].version === 'v2027.1', '展示已预告版本 v2027.1');
  assert(data.history.length === 2, '历史版本列表 2 条');
  assert(data.calcFormula.indexOf('¥') === 0, `计算示例以金额呈现：${data.calcFormula}`);
  await shot(mp, '05-rules.png');

  // ---- 6) 重新同意弹窗 ----
  await open(mp, '/pages/referral/index?scenario=reagree');
  data = await readData(mp);
  assert(data.reAgreeVisible === true, '新版本待同意时弹出同意弹窗');
  assert(data.pendingRuleVersion === 'v2027.1', '弹窗对应新版本 v2027.1');
  await shot(mp, '06-reagree-dialog.png');

  // ---- 7) 补充：外部个人登记表单（证件号密文输入）----
  await open(mp, '/pages/referral/index?scenario=external_form');
  await mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1] as unknown as {
      onFieldInput(e: { currentTarget: { dataset: { field: string } }; detail: { value: string } }): void;
    };
    page.onFieldInput({ currentTarget: { dataset: { field: 'name' } }, detail: { value: '示例姓名' } });
    page.onFieldInput({ currentTarget: { dataset: { field: 'phone' } }, detail: { value: '19999999999' } });
    page.onFieldInput({ currentTarget: { dataset: { field: 'sms_code' } }, detail: { value: '123456' } });
    page.onFieldInput({ currentTarget: { dataset: { field: 'id_no' } }, detail: { value: '00000000000000000X' } });
  });
  await sleep(600);
  const formState = (await mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1] as unknown as {
      data: { form: { id_no: string }; formValid: boolean; activateDisabled: boolean };
    };
    return { idNo: page.data.form.id_no, valid: page.data.formValid, disabled: page.data.activateDisabled };
  })) as { idNo: string; valid: boolean; disabled: boolean };
  assert(formState.idNo === '00000000000000000X', '证件号输入框持有明文（仅输入态）');
  assert(formState.valid === true, '表单校验通过');
  assert(formState.disabled === true, '未勾选同意时提交按钮仍不可点');
  await scrollTop(mp);
  await shot(mp, '07-external-form.png');

  // ---- 8) 补充：提交后只显示脱敏值 ----
  await mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1] as unknown as {
      onAgreeChange(e: { detail: { checked: boolean } }): void;
      onSubmit(): void;
    };
    page.onAgreeChange({ detail: { checked: true } });
    page.onSubmit();
  });
  await sleep(900);
  data = await readData(mp);
  assert(data.viewState === 'registered', '提交后进入已登记分支');
  assert(
    !!data.submittedMasked && data.submittedMasked.masked_id_no === '000***********000X',
    '提交后证件号只显示脱敏值 000***********000X',
  );
  const formAfterSubmit = (await mp.evaluate(() => {
    const pages = getCurrentPages();
    const page = pages[pages.length - 1] as unknown as {
      data: { form: { name: string; phone: string; sms_code: string; id_no: string } };
    };
    return page.data.form;
  })) as { name: string; phone: string; sms_code: string; id_no: string };
  assert(
    !formAfterSubmit.name && !formAfterSubmit.phone && !formAfterSubmit.sms_code && !formAfterSubmit.id_no,
    '提交后表单必须清空：姓名、手机号、验证码、证件号的明文不得留在页面数据里',
  );
  await scrollTop(mp);
  await shot(mp, '08-external-masked.png');

  record('ALL ASSERTIONS PASSED');
  fs.writeFileSync(path.join(EVIDENCE, 'automation-log.txt'), LOG.join('\n') + '\n');
  mp.disconnect();
  process.exit(0);
})().catch((err: Error) => {
  record(`FAILED ${err.message}`);
  fs.mkdirSync(EVIDENCE, { recursive: true });
  fs.writeFileSync(path.join(EVIDENCE, 'automation-log.txt'), LOG.join('\n') + '\n');
  process.exit(1);
});
