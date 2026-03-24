# 家庭开销统计系统

一个纯前端版本的家庭开销统计页面，直接打开 `index.html` 就可以使用。

## 已支持功能

- 新增收入和支出记录
- 分类管理：旅游、水电费、日常采购、餐饮、交通、房租/物业、医疗、教育、娱乐、其他
- 月度汇总：收入、支出、结余、预算使用率
- 分类预算设置和预算执行进度
- 当月分类支出图表
- 最近 6 个月收支趋势
- 按月份、类型、分类、关键字筛选记录
- 本地存储保存数据
- CSV 导出
- 示例数据一键载入

## 使用方式

1. 用浏览器打开 `/Users/ryan/Documents/MyCodex/FirstProject/index.html`
2. 在“新增记录”区域填写家庭收支信息
3. 在“分类预算”区域设置每个分类的月预算
4. 在“记录列表”区域筛选并导出数据

## 发布分享

这个项目是纯前端静态页面，最适合发布到 GitHub Pages、Netlify 或 Vercel。

### GitHub Pages

1. 在 GitHub 创建一个新的仓库
2. 将当前目录代码推送到仓库
3. 打开仓库的 `Settings > Pages`
4. 在 `Build and deployment` 中选择 `Deploy from a branch`
5. 选择 `main` 分支和根目录 `/`
6. 保存后等待 GitHub 生成公开链接

发布完成后，你会得到一个可以直接分享的链接，其他人打开后就能使用系统。

### 重要说明

- 当前版本的数据保存在浏览器 `localStorage`
- 分享链接后，别人可以使用系统，但不会看到你的本地数据
- 如果需要多人共享同一份家庭账本，需要增加后端和数据库

## 本地发布准备

如果你准备发布到 GitHub，可以在项目目录执行：

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin <你的仓库地址>
git push -u origin main
```

## 数据说明

- 数据保存在浏览器 `localStorage`
- 清空浏览器站点数据后，记录会被移除
- “清空全部数据”会同时清空记录和预算
