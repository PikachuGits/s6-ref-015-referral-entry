"""外部个人登记：提交后只显示脱敏值，明文不得留在页面数据里。

分两层校验：
1) 逻辑层：直接运行仓库里的 TypeScript 编译产物，断言登记成功后写入页面的表单是空的；
2) 页面层：断言入口页在登记成功的分支里使用了同一份逻辑，而不是自己拼接脱敏字段。
"""

import json
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
INDEX_TS = ROOT / "miniprogram" / "pages" / "referral" / "index.ts"
LOGIC_JS = ROOT / "miniprogram" / "utils" / "referral-logic.js"


def run_node(script: str) -> dict:
    """在任务目录内执行 node，返回 JSON 结果。"""
    completed = subprocess.run(
        ["node", "-e", script],
        cwd=str(ROOT),
        capture_output=True,
        text=True,
        timeout=60,
        check=False,
    )
    assert completed.returncode == 0, f"node 执行失败：{completed.stderr}"
    return json.loads(completed.stdout)


@pytest.fixture(scope="module")
def patch() -> dict:
    assert LOGIC_JS.is_file(), "缺少编译产物 miniprogram/utils/referral-logic.js，请先 npm run build"
    script = """
const logic = require('./miniprogram/utils/referral-logic.js');
const filled = { name: '示例姓名', phone: '19999999999', sms_code: '123456', id_no: '00000000000000000X' };
// 模拟页面：先持有用户填写的明文，再用登记结果覆盖
const page = { form: filled };
const result = logic.externalRegisteredPatch({ masked_id_no: '000***********000X', masked_phone: '199****9999' });
Object.assign(page, result);
process.stdout.write(JSON.stringify({
  form: page.form,
  formValid: page.formValid,
  maskedIdNo: page.maskedIdNo,
  validAfterClear: logic.validateExternalForm(page.form).valid
}));
"""
    return run_node(script)


def test_form_is_cleared_after_registration(patch: dict) -> None:
    """登记成功后，姓名、手机号、验证码、证件号都必须从页面数据里清掉。"""
    assert patch["form"] == {"name": "", "phone": "", "sms_code": "", "id_no": ""}
    assert patch["formValid"] is False
    assert patch["validAfterClear"] is False


def test_masked_values_are_kept(patch: dict) -> None:
    """清空明文的同时，脱敏值仍要带到已登记状态。"""
    assert patch["maskedIdNo"] == "000***********000X"


def test_page_uses_the_same_logic_on_success() -> None:
    """页面层：登记成功的分支必须使用 externalRegisteredPatch，不能自己拼接脱敏字段。"""
    source = INDEX_TS.read_text(encoding="utf-8")
    assert "externalRegisteredPatch(result.data)" in source
    assert "maskedIdNo: result.data.masked_id_no" not in source
