/**
 * 单元测试（node:test）。外部个人登记成功后，页面数据只保留脱敏值，表单里的明文被清空。
 * 运行：npm run build && npm test
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import { externalRegisteredPatch, validateExternalForm } from '../miniprogram/utils/referral-logic';

test('登记成功后的页面数据不保留明文证件号、手机号和验证码', () => {
  const patch = externalRegisteredPatch({
    masked_id_no: '000***********000X',
    masked_phone: '199****9999',
  });
  assert.deepEqual(patch.form, { name: '', phone: '', sms_code: '', id_no: '' });
  assert.deepEqual(patch.formErrors, { name: '', phone: '', sms_code: '', id_no: '' });
  assert.equal(patch.formValid, false);
  // 脱敏值照常带过去，供已登记状态展示
  assert.equal(patch.maskedIdNo, '000***********000X');
  assert.equal(patch.maskedPhone, '199****9999');
  assert.deepEqual(patch.submittedMasked, { masked_id_no: '000***********000X', masked_phone: '199****9999' });
});

test('清空后的表单不能再次提交，且每次调用返回新的表单对象', () => {
  const first = externalRegisteredPatch({});
  const second = externalRegisteredPatch({});
  assert.equal(validateExternalForm(first.form).valid, false);
  assert.notEqual(first.form, second.form);
});
