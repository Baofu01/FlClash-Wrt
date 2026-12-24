# FlClash Wrt

OpenWrt 上的 Mihomo（Clash Meta）管理面板：**订阅原规则 + 智能自适应**（手动/学习覆盖、下载直连等）。

## 功能

- LuCI 面板：节点、连接诊断、订阅、设置、智能分流
- **智能自适应**：在订阅规则之上叠加内网保护、手动指定、下载 CDN 直连、本地学习
- **订阅原规则 / 全局 / 全部直连** 模式可切换
- 自动恢复：Google 探测、备用节点切换、订阅热更新（尽量不断网）
- 游戏免打扰、连接卡住时自动更新订阅

## 目录结构

```
src/                         # 便于阅读的源码副本
  flw_backend.py             # 后端（rpcd）
  flw_ui.js                  # 前端
  flw_init                   # init 脚本
usr/libexec/rpcd/flw         # 安装到路由器的后端
www/luci-static/.../flw*.js  # LuCI 视图
etc/init.d/flw
usr/share/luci/menu.d/
usr/share/rpcd/acl.d/
usr/lib/flw/rules/           # geosite 规则种子（.mrs）
```

> 内核 `mihomo` 体积较大，不在本仓库中；请自行放到 `/usr/lib/flw/mihomo`，并准备 GeoIP 数据库。

## 部署提示

将对应路径文件拷到 OpenWrt 后：

```sh
chmod 755 /usr/libexec/rpcd/flw /etc/init.d/flw
/etc/init.d/flw enable
# 在面板绑定 HTTPS 订阅并启动
```

运行时数据（订阅内容、密钥、学习缓存）位于 `/etc/flw` 与 `/tmp/flw`，**请勿提交到 Git**。

## 许可

按你自己的需要补充许可证。本仓库为个人备份/分享用途。
