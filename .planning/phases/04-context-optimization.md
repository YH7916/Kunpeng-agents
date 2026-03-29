# Phase 4: 上下文优化 (Week 7-8)

## 目标
深度优化上下文使用，进一步降低 Token 成本

## 成功标准
- [ ] Skills 上下文减少 30%+
- [ ] Memory 检索准确率 > 85%
- [ ] 缓存命中率 > 40%
- [ ] 总成本节省达到 70%+

## 技术任务

### 4.1 Skills 上下文优化
**时间**: 2 天

优化策略（借鉴 OpenClaw 文章）：
1. 只加载相关的 Skills
2. 压缩 name 和 description
3. 延迟加载完整内容

实现：
```typescript
// 第一阶段：只加载 name + description
loadSkillsSummary()

// 第二阶段：按需加载完整内容
loadSkillDetail(skillName)
```

关键文件：
- `src/context/skills-optimizer.ts`

### 4.2 Memory 向量检索
**时间**: 3 天

实现功能：
- 向量化 Memory 内容
- 混合搜索（向量 + 关键词）
- MMR 去重
- 时间衰减

技术栈：
- Embedding: OpenAI text-embedding-3-small
- 向量数据库: SQLite + sqlite-vec
- 全文搜索: FTS5

关键文件：
- `src/memory/embeddings.ts`
- `src/memory/search.ts`
- `src/memory/hybrid.ts`

### 4.3 智能缓存系统
**时间**: 2 天

缓存策略：
1. **语义缓存**: 相似请求返回缓存结果
2. **结果缓存**: 完全相同的请求直接返回
3. **部分缓存**: 缓存中间结果

缓存层级：
```
L1: 内存缓存（最近 100 条）
L2: SQLite 缓存（持久化）
L3: 向量相似度缓存（语义匹配）
```

关键文件：
- `src/cache/manager.ts`
- `src/cache/semantic.ts`

### 4.4 上下文压缩
**时间**: 2 天

压缩策略：
1. 移除冗余信息
2. 总结长对话历史
3. 提取关键信息

实现：
```typescript
// 使用便宜模型压缩上下文
compressContext(longContext) {
  return callModel('claude-haiku', {
    prompt: '总结以下内容的关键信息...',
    context: longContext
  })
}
```

关键文件：
- `src/context/compressor.ts`

## 测试计划

### 性能测试
- 上下文大小对比
- 缓存命中率
- 响应时间

### 质量测试
- Memory 检索准确率
- 压缩后信息保留度

## 交付检查清单

- [ ] Skills 优化完成
- [ ] Memory 检索正常
- [ ] 缓存系统工作
- [ ] 上下文压缩有效
- [ ] 成本节省达标（70%+）
