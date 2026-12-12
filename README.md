# S6-REF-015 — 转介绍登记入口与奖励规则页

本目录是 ClawHunt #2985 的独立交付仓库。小程序源码位于 `miniprogram/`，采用微信原生小程序 + TypeScript + TDesign 小程序组件；接口按工单要求使用本地 mock，不包含客户名称或真实个人信息。

## 页面与交互

- `miniprogram/pages/referral/index`：未登记会员一键开通、外部个人登记表单、员工账号拦截、已登记资料和三个入口、新规则重新同意弹窗。
- `miniprogram/pages/referral/rules`：公开规则页，不读取登录态；固定显示「归属以首次报备为准」，展示当前规则 `summary_md`、整数分计算示例、预告版本与历史版本。
- `miniprogram/mock/referral.ts`：虚构规则与账号场景；页面可用 query `scenario` 切换联调状态。
- `miniprogram/utils/referral-logic.ts`：按钮闸门、外部表单校验、证件号/手机号脱敏、金额格式化与整数分计算。

场景参数：`unregistered_member`、`external_form`、`member_registered`、`external_unverified`、`external_verified`、`staff`、`reagree`。默认入口为 `unregistered_member`。规则页不依赖场景参数或会话。

三个已登记入口只做本单要求的入口占位提示；报备详情与奖励子页面不属于本单交付范围。

## 技术与隐私

- 规则金额以整数分保存；比例以万分比整数表示，展示前再格式化，避免浮点误差。
- 外部个人的证件号输入使用 `t-input type="password"`；mock 提交结果只返回脱敏证件号与手机号，页面提交态也只保存脱敏值。
- 测试数据为虚构样例，格式校验不验证证件校验位；演示环境不会发送短信。
- 不接第三方境外 SDK，不向任何服务发起网络请求。`summary_md` 转换为固定结构 rich-text nodes，不解释 HTML 标签、属性或远程资源。
- 真实对接点：账号/角色与数据范围接入 S3-MINI / S2-IAM；规则数据接入规则版本服务；开通与登记分别接入转介绍登记接口。接入前保持 mock，不假定客户仓库里的接口路径或字段。

## 安装、构建与测试

要求 Node.js 与 npm；Python 测试使用本任务独立 `.venv`。

```bash
npm ci
npm run sync:tdesign
npm run build
npm run typecheck
npm test
```

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m pytest -q
```

`npm run build` 将小程序 TypeScript 编译为同目录 `.js` 文件，微信开发者工具读取这些 `.js`。`npm run sync:tdesign` 从本仓库自己的 `node_modules` 生成 `miniprogram/miniprogram_npm/tdesign-miniprogram`，该目录是运行小程序所需的本地组件构建产物。

## 自动化截图

截图自动化脚本为 `e2e/capture.ts`，连接微信开发者工具自动化端口，并为六种验收状态及外部登记/脱敏补充状态截图；测试不会把未生成的截图伪装成通过。

```bash
/Applications/wechatwebdevtools.app/Contents/MacOS/cli auto \
  --project "$(pwd)" --auto-port 9420 --trust-project
WS_ENDPOINT=ws://127.0.0.1:9420 npm run e2e
```

**截图状态：已完成。** 使用工程配置的有效开发 AppID，在微信开发者工具模拟器运行 E2E，已生成六张验收截图及两张外部个人表单/脱敏补充图；最后一行断言日志为 `ALL ASSERTIONS PASSED`。这些是开发者工具模拟器截图，未在真机验证。

截图文件：

1. `evidence/01-unregistered.png`
2. `evidence/02-member-registered.png`
3. `evidence/03-external-unverified.png`
4. `evidence/04-staff.png`
5. `evidence/05-rules.png`（未登录打开规则页）
6. `evidence/06-reagree-dialog.png`

补充图：`evidence/07-external-form.png`、`evidence/08-external-masked.png`。自动化断言日志见 `evidence/automation-log.txt`。

## 验收映射

| 验收标准（原文） | 实现与验证 | 交付证据 |
|---|---|---|
| 6 种状态各有一张截图 | `e2e/capture.ts` 覆盖未登记会员、会员已登记、外部未核验、员工账号、公开规则页、重新同意弹窗；`tests/test_ac1_p2985.py` 检查六个 PNG 的存在与有效性 | 六张模拟器截图已生成：`evidence/01-unregistered.png` 至 `evidence/06-reagree-dialog.png` |
| 未勾选同意规则时开通按钮不可点（单元测试） | `canActivate` / `activateDisabled` 决定按钮禁用态，WXML `disabled="{{activateDisabled}}"` 绑定；pytest 与 TypeScript 单测验证勾选前后，E2E 验证页面状态与点击无效 | `tests/test_ac2_p2985.py`、`tests/referral-logic.test.ts`；E2E 日志验证初始禁用、点击不生效、勾选后启用 |
| 规则页在未登录状态下可以打开，并显示「归属以首次报备为准」（截图） | `rules.ts` 不读取登录态，公开 mock 接口无需会话；固定提示常量由规则数据提供；pytest 与 E2E 断言文案和版本数据 | `evidence/05-rules.png`（未登录模拟器截图）；`tests/test_ac3_p2985.py`、`evidence/automation-log.txt` |

范围要求「证件号提交后只显示脱敏值」：外部个人登记成功后，页面通过 `externalRegisteredPatch` 写入脱敏值，并同时清空表单里的姓名、手机号、验证码和证件号，明文不再留在页面数据里。证据：`tests/test_form_reset_p2985.py`、`tests/referral-privacy.test.ts`，以及 `evidence/automation-log.txt` 中「提交后表单必须清空」一条断言。

范围要求「外部个人未核验时提示『核验通过前奖励暂不结算』」：入口页用提示条显示这句话，并显式打开提示条的显示开关（该组件默认不显示）。证据：`evidence/03-external-unverified.png`；`tests/test_verify_notice_p2985.py` 在源码层守住显示开关，E2E 量取提示条在模拟器里的实际高度，确认它确实出现在屏幕上。

## 当前校验记录

- `npm run build`：通过。
- `npm run typecheck`：通过。
- `npm test`：22 项 TypeScript 单测通过。
- 在仓库目录内执行 `.venv/bin/python -m pytest -q`：21 项验收 pytest 全部通过。
- `WS_ENDPOINT=ws://127.0.0.1:9420 npm run e2e`：自动化断言通过并生成 8 张 PNG；日志末尾为 `ALL ASSERTIONS PASSED`。
- 微信开发者工具模拟器截图尺寸为 320×693；尚未执行真机预览/真机验收。
- 所有接口均为虚构 mock 数据；真实 S3-MINI / S2-IAM 对接和真机验收不在本次本地验证范围。
- 完整校验记录见 `evidence/run-report.md`。