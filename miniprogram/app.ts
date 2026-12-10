/**
 * 应用入口。
 *
 * 说明：本单是纯前端页面，登录态由依赖工单 S3-MINI / S2-IAM 提供。
 * 这里不实现登录，只保留一个可空的会话占位，供入口页读取账号类型。
 * 规则页不读取该会话，因此未登录也能直接打开。
 */

export interface Session {
  user_id: string;
  account_type: 'member' | 'external' | 'staff';
}

export interface GlobalData {
  appName: string;
  /** 真实环境由 S3-MINI 登录态注入；mock 阶段恒为 null。 */
  session: Session | null;
}

App<{ globalData: GlobalData }>({
  globalData: {
    appName: '会员小程序',
    session: null,
  },
});
