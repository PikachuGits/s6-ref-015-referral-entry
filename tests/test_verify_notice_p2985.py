"""外部个人未核验时的提示条：订单要求页面提示「核验通过前奖励暂不结算」。

提示条组件（TDesign notice-bar）默认不显示，页面必须显式打开。本测试在源码层守住这一点；
「是否真的出现在屏幕上」由 e2e/capture.ts 在模拟器里检查节点高度。
"""

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
INDEX_WXML = (ROOT / "miniprogram" / "pages" / "referral" / "index.wxml").read_text(encoding="utf-8")


def _notice_bar_tag() -> str:
    start = INDEX_WXML.index("<t-notice-bar")
    return INDEX_WXML[start : INDEX_WXML.index("/>", start) + 2]


def test_notice_bar_is_explicitly_visible() -> None:
    """不写 visible 时组件不渲染，提示文案会只存在于页面数据里。"""
    tag = _notice_bar_tag()
    assert 'visible="{{true}}"' in tag
    assert 'content="{{verifyHint}}"' in tag


def test_notice_bar_only_shows_when_there_is_a_hint() -> None:
    assert 'wx:if="{{verifyHint}}"' in _notice_bar_tag()
