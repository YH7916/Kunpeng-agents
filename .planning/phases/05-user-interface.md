# Phase 5: 用户界面 (Week 9-10)

## 目标
提供友好的 Web 控制台和配置界面

## 成功标准
- [ ] Web 控制台可访问
- [ ] 实时显示成本数据
- [ ] 配置可视化编辑
- [ ] 响应式设计

## 技术任务

### 5.1 Web 服务器
**时间**: 1 天

技术栈：
- Express (后端)
- React + Vite (前端)
- TailwindCSS (样式)

关键文件：
- `packages/optimizer-ui/src/server.ts`
- `packages/optimizer-ui/src/app.tsx`

### 5.2 成本仪表板
**时间**: 2-3 天

显示内容：
- 今日/本周/本月成本
- 节省金额和比例
- 模型使用分布（饼图）
- 成本趋势（折线图）
- 最近请求列表

关键文件：
- `packages/optimizer-ui/src/pages/dashboard.tsx`
- `packages/optimizer-ui/src/components/cost-chart.tsx`

### 5.3 配置管理界面
**时间**: 2 天

配置项：
- 模型路由策略
- 复杂度阈值
- Agent 启用/禁用
- API Keys 管理

关键文件：
- `packages/optimizer-ui/src/pages/settings.tsx`

### 5.4 日志查看器
**时间**: 1 天

功能：
- 实时日志流
- 过滤和搜索
- 详细请求信息

关键文件：
- `packages/optimizer-ui/src/pages/logs.tsx`

## 交付检查清单

- [ ] UI 可访问
- [ ] 数据显示正确
- [ ] 配置可保存
- [ ] 响应式设计
